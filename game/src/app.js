import { createAudioSynth } from './audio-synth.js';
import { chooseCaptainCard } from './captain-ai.js';
import { createRng } from './cards-deck.js';
import {
  CAPTAINS,
  addRelicToLadder,
  createLadderState,
  getCaptainByIndex,
  isCaptainUnlocked,
  recordCaptainVictory,
} from './captains-ladder.js';
import { CANVAS_HEIGHT, CANVAS_WIDTH, GAME_RULES, SUIT_META } from './config.js';
import { rollRelicChoices } from './harbour-relics.js';
import {
  computeTableLayout,
  computeTitleLayout,
  renderEndOverlay,
  renderHelpOverlay,
  renderTable,
  renderTitleScreen,
} from './render-table.js';
import { buildShotScene, parseShotQuery } from './shots.js';
import { createDuelState, getCurrentTrump, getLegalCards, resolveFullTrick } from './trick-rules.js';

function pointInRect(px, py, rect) {
  return px >= rect.x && px <= rect.x + rect.w && py >= rect.y && py <= rect.y + rect.h;
}

function summarizeReport(report, captainName) {
  if (!report) return 'Your lead — click a card or press 1-9.';
  const winnerName = report.winner === 'player' ? 'You' : captainName;
  const parts = [`${winnerName} won (${report.trickDamage} dmg)`];

  const totalHeal = (report.winnerHeal ?? 0) + (report.playerBuoyHeal ?? 0);
  if (totalHeal > 0) parts.push(`+${totalHeal} heal`);
  if (report.tideDelta > 0) parts.push(`Tide +${report.tideDelta} -> ${report.tideAfterTideRise}`);
  else parts.push('Tide held');

  if (report.playerDrowned.length > 0 || report.captainDrowned.length > 0) {
    const drownParts = [];
    if (report.playerDrowned.length > 0) {
      drownParts.push(`You ${report.playerDrowned.length} (-${report.playerDrownDamage}HP)`);
    }
    if (report.captainDrowned.length > 0) {
      drownParts.push(`${captainName.split(' ')[0]} ${report.captainDrowned.length} (-${report.captainDrownDamage}HP)`);
    }
    parts.push(`Drowned: ${drownParts.join(', ')}`);
  }
  if (report.revived) parts.push('SECOND WIND REVIVE!');
  if (report.newRoundDealt) parts.push('New hand dealt');
  return parts.join(' · ');
}

export function startApp(canvas) {
  if (!canvas) return null;
  const ctx = canvas.getContext('2d');
  const params = new URLSearchParams(window.location.search);
  const seedParam = Number(params.get('seed'));
  const baseSeed = Number.isFinite(seedParam) && seedParam !== 0 ? seedParam : GAME_RULES.defaultSeed;

  const audio = createAudioSynth();
  let ladder = createLadderState();
  let duel = null;
  let aiRng = createRng(baseSeed + 101);
  let screen = 'title';
  let showHelp = false;
  let hoveredCardId = null;
  let hoveredAction = null;
  let hoveredButton = null;
  let relicChoices = [];
  let endHitboxes = { buttons: [] };
  let activeTimers = [];
  let actionToken = 0;

  const ui = {
    phase: 'player_turn',
    hoveredCardId: null,
    hoveredButton: null,
    muted: false,
    displayCaptainCard: null,
    displayPlayerCard: null,
    displayLeader: null,
    displayWinner: null,
    displayTrump: null,
    displayTide: null,
    statusLine: '',
    roundBanner: null,
    splashes: [],
    drownGhosts: [],
  };

  let tideAnim = null;
  let drownAnim = null;

  function clearTimers() {
    for (const id of activeTimers) {
      window.clearTimeout(id);
    }
    activeTimers = [];
  }

  function schedule(delayMs, fn) {
    const token = actionToken;
    const id = window.setTimeout(() => {
      if (token !== actionToken) return;
      fn();
    }, delayMs);
    activeTimers.push(id);
  }

  function addSplash(x, y, text, kind = 'damage', durationMs = 900) {
    ui.splashes.push({
      x,
      y,
      text,
      kind,
      startedAt: performance.now(),
      durationMs,
      progress: 0,
      seedOffset: (ui.splashes.length * 1.1) % (Math.PI * 2),
    });
  }

  function prepareTurn() {
    if (!duel || duel.status !== 'playing') return;
    clearTimers();
    ui.displayCaptainCard = null;
    ui.displayPlayerCard = null;
    ui.displayLeader = null;
    ui.displayWinner = null;
    ui.displayTrump = null;
    ui.roundBanner = null;
    ui.drownGhosts = [];
    drownAnim = null;
    tideAnim = null;
    ui.displayTide = duel.tide;

    if (duel.leader === 'captain') {
      ui.phase = 'awaiting_ai';
      ui.statusLine = `${duel.captain.name} is choosing a lead...`;
      schedule(380, () => {
        if (!duel || duel.status !== 'playing') return;
        const cCard = chooseCaptainCard({ ...duel, leadCard: null }, aiRng);
        duel = { ...duel, leadCard: cCard };
        audio.playCard();
        ui.phase = 'player_turn';
        ui.displayCaptainCard = cCard;
        ui.displayLeader = 'captain';
        ui.statusLine = `${duel.captain.name} led ${SUIT_META[cCard.suit].name} ${cCard.value}. Follow suit if able.`;
      });
    } else {
      ui.phase = 'player_turn';
      ui.statusLine = duel.lastReport
        ? summarizeReport(duel.lastReport, duel.captain.name)
        : 'Your lead — click a card or press 1-9.';
    }
  }

  function startDuel(captainIndex = ladder.selectedIndex) {
    actionToken += 1;
    clearTimers();
    const captain = getCaptainByIndex(captainIndex);
    const duelSeed = baseSeed + captainIndex * 31;
    aiRng = createRng(duelSeed + 77);
    duel = createDuelState({
      captain,
      relicIds: ladder.relicIds,
      seed: duelSeed,
      startingLeader: 'player',
    });
    relicChoices = [];
    screen = 'duel';
    showHelp = false;
    hoveredCardId = null;
    hoveredAction = null;
    ui.splashes = [];
    ui.drownGhosts = [];
    ui.roundBanner = null;
    ui.displayTide = duel.tide;
    audio.playNewHand();
    prepareTurn();
  }

  function finalizeEndOfTrick() {
    if (!duel) return;
    if (duel.status === 'win') {
      const defeatedIdx = duel.captain.index;
      ladder = recordCaptainVictory(ladder, defeatedIdx);
      const draftRng = createRng(baseSeed + defeatedIdx * 53 + duel.trickNumber);
      relicChoices = rollRelicChoices(ladder.relicIds, draftRng);
      screen = 'win';
      hoveredAction = null;
      audio.playFanfare(true);
    } else if (duel.status === 'loss') {
      relicChoices = [];
      screen = 'loss';
      hoveredAction = null;
      audio.playFanfare(false);
    } else {
      prepareTurn();
    }
  }

  function commitResolvedTrick(leadCardId, followCardId, pCard, cCard) {
    const preLayout = computeTableLayout(duel);
    const prevLeader = duel.leader;
    const prevTrump = getCurrentTrump(duel.trickNumber, duel.captain);

    duel = resolveFullTrick(duel, leadCardId, followCardId, aiRng);
    const report = duel.lastReport;

    ui.phase = 'trick_pause';
    ui.displayPlayerCard = pCard;
    ui.displayCaptainCard = cCard;
    ui.displayLeader = prevLeader;
    ui.displayWinner = report?.winner ?? null;
    ui.displayTrump = prevTrump;
    ui.statusLine = summarizeReport(report, duel.captain.name);

    // Trick audio + damage/heal splashes
    const isTrumpWin = report.winType === 'trump-cut';
    if (report.winner === 'player') {
      audio.playWin(isTrumpWin);
      if (report.trickDamage > 0) {
        audio.playSplash(report.trickDamage);
        addSplash(945, 42, `-${report.trickDamage} HP`, 'damage');
      }
    } else {
      audio.playLoseTrick();
      if (report.trickDamage > 0) {
        audio.playSplash(report.trickDamage);
        addSplash(420, 534, `-${report.trickDamage} HP`, 'damage');
      }
    }

    if (report.winnerHeal > 0) {
      audio.playHeal();
      if (report.winner === 'player') {
        addSplash(455, 534, `+${report.winnerHeal} HP`, 'heal');
      } else {
        addSplash(915, 42, `+${report.winnerHeal} HP`, 'heal');
      }
    }
    if (report.playerBuoyHeal > 0) {
      audio.playHeal();
      addSplash(355, 534, `+${report.playerBuoyHeal} BUOY`, 'heal');
    }
    if (report.revived) {
      audio.playFanfare(true);
      addSplash(480, 514, 'REVIVED +6 HP!', 'heal', 1200);
    }

    // Build drown ghosts if any cards drowned on tide rise
    const playerDrownIds = new Set(report.playerDrowned.map((c) => c.id));
    const captainDrownIds = new Set(report.captainDrowned.map((c) => c.id));
    const ghosts = [];
    for (const item of preLayout.playerCardRects) {
      if (playerDrownIds.has(item.card.id)) {
        ghosts.push({
          ...item,
          isPlayer: true,
          captain: duel.captain,
          tideAfter: report.tideAfterTideRise,
          progress: 0,
        });
      }
    }
    for (const item of preLayout.captainCardRects) {
      if (captainDrownIds.has(item.card.id)) {
        ghosts.push({
          ...item,
          isPlayer: false,
          captain: duel.captain,
          tideAfter: report.tideAfterTideRise,
          progress: 0,
        });
      }
    }

    const hasTideStep = report.tideDelta > 0 || ghosts.length > 0;
    const clashDelay = 560;

    if (hasTideStep) {
      schedule(clashDelay, () => {
        tideAnim = {
          from: report.tideBefore,
          to: report.tideAfterTideRise,
          startedAt: performance.now(),
          durationMs: 460,
        };
        if (ghosts.length > 0) {
          ui.drownGhosts = ghosts;
          drownAnim = { startedAt: performance.now(), durationMs: 650 };
          audio.playDrown(ghosts.length);
          if (report.playerDrownDamage > 0) {
            addSplash(430, 534, `-${report.playerDrownDamage} DROWN`, 'damage');
          }
          if (report.captainDrownDamage > 0) {
            addSplash(945, 42, `-${report.captainDrownDamage} DROWN`, 'damage');
          }
        }
      });
    }

    const postTideTime = clashDelay + (hasTideStep ? 700 : 120);
    if (report.newRoundDealt && duel.status === 'playing') {
      schedule(postTideTime, () => {
        ui.drownGhosts = [];
        ui.displayTide = duel.tide;
        ui.roundBanner = `ROUND ${duel.round} — TIDE RESET & NEW HAND`;
        audio.playNewHand();
      });
      schedule(postTideTime + 640, finalizeEndOfTrick);
    } else {
      schedule(postTideTime, finalizeEndOfTrick);
    }
  }

  function playPlayerCard(card) {
    if (!duel || duel.status !== 'playing' || ui.phase !== 'player_turn') return;
    const legal = getLegalCards(duel.playerHand, duel.leadCard);
    if (!legal.some((c) => c.id === card.id)) return;

    audio.unlock();
    audio.playCard();

    if (duel.leader === 'player') {
      ui.phase = 'awaiting_ai';
      ui.displayPlayerCard = card;
      ui.displayLeader = 'player';
      ui.statusLine = `You led ${SUIT_META[card.suit].name} ${card.value}...`;
      schedule(360, () => {
        if (!duel || duel.status !== 'playing') return;
        const cCard = chooseCaptainCard({ ...duel, leadCard: card }, aiRng);
        audio.playCard();
        commitResolvedTrick(card.id, cCard.id, card, cCard);
      });
    } else {
      const cCard = duel.leadCard;
      commitResolvedTrick(cCard.id, card.id, card, cCard);
    }
  }

  function pickRelicAndAdvance(index) {
    const relic = relicChoices[index];
    if (!relic) return;
    audio.unlock();
    audio.playClick();
    ladder = addRelicToLadder(ladder, relic.id);
    const defeatedFinal = duel && duel.captain.index === CAPTAINS.length - 1;
    relicChoices = [];
    if (defeatedFinal) {
      screen = 'title';
    } else {
      startDuel(ladder.selectedIndex);
    }
  }

  function toggleMute() {
    audio.toggleMute();
    ui.muted = audio.isMuted();
  }

  function toCanvasCoords(evt) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = CANVAS_WIDTH / rect.width;
    const scaleY = CANVAS_HEIGHT / rect.height;
    return {
      x: (evt.clientX - rect.left) * scaleX,
      y: (evt.clientY - rect.top) * scaleY,
    };
  }

  function handlePointerMove(evt) {
    const { x, y } = toCanvasCoords(evt);
    hoveredCardId = null;
    hoveredAction = null;
    hoveredButton = null;

    if (showHelp) return;

    if (screen === 'title') {
      const tLayout = computeTitleLayout();
      if (pointInRect(x, y, tLayout.playBtn)) {
        hoveredAction = 'play';
        return;
      }
      for (const item of tLayout.captainCards) {
        if (isCaptainUnlocked(ladder, item.index) && pointInRect(x, y, item)) {
          hoveredAction = `captain:${item.index}`;
          return;
        }
      }
      return;
    }

    if (screen === 'win' || screen === 'loss') {
      for (const btn of endHitboxes.buttons) {
        if (pointInRect(x, y, btn)) {
          hoveredAction = btn.action;
          return;
        }
      }
      return;
    }

    if (screen === 'duel' && duel) {
      const dLayout = computeTableLayout(duel);
      for (const btn of dLayout.buttons) {
        if (pointInRect(x, y, btn)) {
          hoveredButton = btn.action;
          return;
        }
      }
      if (ui.phase === 'player_turn') {
        const legalIds = new Set(getLegalCards(duel.playerHand, duel.leadCard).map((c) => c.id));
        for (const item of dLayout.playerCardRects) {
          const hitRect = { x: item.x, y: item.y - 16, w: item.w, h: item.h + 16 };
          if (legalIds.has(item.card.id) && pointInRect(x, y, hitRect)) {
            hoveredCardId = item.card.id;
            return;
          }
        }
      }
    }
  }

  function handleClick(evt) {
    audio.unlock();
    const { x, y } = toCanvasCoords(evt);

    if (showHelp) {
      showHelp = false;
      audio.playClick();
      return;
    }

    if (screen === 'title') {
      const tLayout = computeTitleLayout();
      if (pointInRect(x, y, tLayout.playBtn)) {
        audio.playClick();
        startDuel(ladder.selectedIndex);
        return;
      }
      for (const item of tLayout.captainCards) {
        if (isCaptainUnlocked(ladder, item.index) && pointInRect(x, y, item)) {
          audio.playClick();
          ladder = { ...ladder, selectedIndex: item.index };
          return;
        }
      }
      return;
    }

    if (screen === 'win' || screen === 'loss') {
      for (const btn of endHitboxes.buttons) {
        if (pointInRect(x, y, btn)) {
          if (btn.action.startsWith('pick_relic:')) {
            pickRelicAndAdvance(Number(btn.action.split(':')[1]));
          } else if (btn.action === 'next_duel' || btn.action === 'retry') {
            audio.playClick();
            startDuel(ladder.selectedIndex);
          } else if (btn.action === 'to_title') {
            audio.playClick();
            actionToken += 1;
            clearTimers();
            screen = 'title';
          }
          return;
        }
      }
      return;
    }

    if (screen === 'duel' && duel) {
      const dLayout = computeTableLayout(duel);
      for (const btn of dLayout.buttons) {
        if (pointInRect(x, y, btn)) {
          if (btn.action === 'mute') {
            toggleMute();
          } else if (btn.action === 'help') {
            audio.playClick();
            showHelp = !showHelp;
          } else if (btn.action === 'restart') {
            audio.playClick();
            startDuel(duel.captain.index);
          }
          return;
        }
      }
      if (ui.phase === 'player_turn') {
        for (const item of dLayout.playerCardRects) {
          const hitRect = { x: item.x, y: item.y - 16, w: item.w, h: item.h + 16 };
          if (pointInRect(x, y, hitRect)) {
            playPlayerCard(item.card);
            return;
          }
        }
      }
    }
  }

  function handleKeyDown(evt) {
    audio.unlock();
    const key = evt.key.toLowerCase();

    if (key === 'm') {
      toggleMute();
      return;
    }
    if (key === 'h') {
      if (screen === 'duel') {
        showHelp = !showHelp;
        audio.playClick();
      }
      return;
    }
    if (key === 'escape' && showHelp) {
      showHelp = false;
      audio.playClick();
      return;
    }
    if (key === 'r') {
      if (screen === 'duel' && duel) {
        audio.playClick();
        startDuel(duel.captain.index);
      } else if (screen === 'loss' && duel) {
        audio.playClick();
        startDuel(duel.captain.index);
      }
      return;
    }
    if (key === 'enter' || key === ' ') {
      if (screen === 'title') {
        evt.preventDefault();
        audio.playClick();
        startDuel(ladder.selectedIndex);
      } else if (screen === 'loss') {
        evt.preventDefault();
        audio.playClick();
        startDuel(ladder.selectedIndex);
      }
      return;
    }
    if (screen === 'win' && relicChoices.length > 0) {
      const idx = Number(evt.key) - 1;
      if (Number.isInteger(idx) && idx >= 0 && idx < relicChoices.length) {
        pickRelicAndAdvance(idx);
      }
      return;
    }
    if (screen === 'duel' && !showHelp && duel && ui.phase === 'player_turn') {
      const num = Number(evt.key);
      if (Number.isInteger(num) && num >= 1 && num <= 9) {
        const card = duel.playerHand[num - 1];
        if (card) playPlayerCard(card);
      }
    }
  }

  canvas.addEventListener('pointermove', handlePointerMove);
  canvas.addEventListener('click', handleClick);
  window.addEventListener('keydown', handleKeyDown);

  const shotQuery = parseShotQuery(window.location.search);
  const frozenShot = shotQuery.shot ? buildShotScene(shotQuery.shot, shotQuery.seed) : null;
  if (frozenShot) {
    ladder = frozenShot.ladder;
    duel = frozenShot.duel;
    screen = frozenShot.screen;
    relicChoices = frozenShot.relicChoices;
    hoveredAction = frozenShot.hoveredAction;
    Object.assign(ui, frozenShot.ui);
    hoveredCardId = frozenShot.ui.hoveredCardId ?? null;
  }

  let rafId = 0;
  function frame(nowMs) {
    const timeSec = frozenShot ? frozenShot.timeSec : nowMs * 0.001;
    if (frozenShot) {
      ui.hoveredCardId = hoveredCardId;
      if (screen === 'title') {
        renderTitleScreen(ctx, ladder, hoveredAction, timeSec);
      } else if (duel) {
        renderTable(ctx, duel, ui, timeSec);
        if (screen === 'win' || screen === 'loss') {
          endHitboxes = renderEndOverlay(ctx, duel, hoveredAction, relicChoices);
        }
      }
      rafId = window.requestAnimationFrame(frame);
      return;
    }
    ui.hoveredCardId = hoveredCardId;
    ui.hoveredButton = hoveredButton;

    // Update active animations
    ui.splashes = ui.splashes.filter((s) => {
      const t = (nowMs - s.startedAt) / s.durationMs;
      s.progress = t;
      return t < 1;
    });

    if (tideAnim) {
      const t = Math.min(1, (nowMs - tideAnim.startedAt) / tideAnim.durationMs);
      ui.displayTide = tideAnim.from + (tideAnim.to - tideAnim.from) * t;
      if (t >= 1) tideAnim = null;
    } else if (duel) {
      ui.displayTide = duel.tide;
    }

    if (drownAnim && ui.drownGhosts.length > 0) {
      const t = Math.min(1, (nowMs - drownAnim.startedAt) / drownAnim.durationMs);
      for (const ghost of ui.drownGhosts) {
        ghost.progress = t;
      }
      if (t >= 1) {
        drownAnim = null;
        ui.drownGhosts = [];
      }
    }

    if (screen === 'title') {
      renderTitleScreen(ctx, ladder, hoveredAction, timeSec);
    } else if (duel) {
      renderTable(ctx, duel, ui, timeSec);
      if (showHelp) {
        renderHelpOverlay(ctx, duel);
      } else if (screen === 'win' || screen === 'loss') {
        endHitboxes = renderEndOverlay(ctx, duel, hoveredAction, relicChoices);
      }
    }

    rafId = window.requestAnimationFrame(frame);
  }
  rafId = window.requestAnimationFrame(frame);

  return {
    stop() {
      actionToken += 1;
      clearTimers();
      window.cancelAnimationFrame(rafId);
      canvas.removeEventListener('pointermove', handlePointerMove);
      canvas.removeEventListener('click', handleClick);
      window.removeEventListener('keydown', handleKeyDown);
    },
  };
}

if (typeof document !== 'undefined') {
  const canvas = document.getElementById('game-canvas');
  if (canvas) {
    startApp(canvas);
  }
}
