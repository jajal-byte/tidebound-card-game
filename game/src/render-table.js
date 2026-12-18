import { CAPTAINS, isCaptainUnlocked } from './captains-ladder.js';
import { CANVAS_HEIGHT, CANVAS_WIDTH, GAME_RULES, PALETTE, SUIT_META, SUIT_ORDER } from './config.js';
import { getRelicById } from './harbour-relics.js';
import { drawCard, drawSuitIcon, roundRectPath } from './render-cards.js';
import { getCurrentTrump, getLegalCards, getNextTrump } from './trick-rules.js';

/**
 * Draw procedural Canvas2D relic emblem (avoids coral and gold to preserve strict palette semantics).
 */
export function drawRelicIcon(ctx, relic, cx, cy, size) {
  const r = size * 0.5;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = relic?.color || PALETTE.deepTeal;
  ctx.strokeStyle = PALETTE.borderInk;
  ctx.lineWidth = Math.max(1.8, size * 0.06);

  // Medallion frame
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = PALETTE.creamSoft;
  ctx.fill();
  ctx.strokeStyle = relic?.color || PALETTE.deepTeal;
  ctx.stroke();

  ctx.fillStyle = relic?.color || PALETTE.deepTeal;
  ctx.strokeStyle = relic?.color || PALETTE.deepTeal;
  const icon = relic?.icon || 'hull';
  if (icon === 'hull' || icon === 'satchel' || icon === 'locker') {
    roundRectPath(ctx, -r * 0.44, -r * 0.34, r * 0.88, r * 0.68, 4);
    ctx.fill();
    ctx.strokeStyle = PALETTE.creamSoft;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-r * 0.4, 0);
    ctx.lineTo(r * 0.4, 0);
    ctx.stroke();
  } else if (icon === 'pearl' || icon === 'buoy') {
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PALETTE.creamSoft;
    ctx.beginPath();
    ctx.arc(-r * 0.14, -r * 0.14, r * 0.12, 0, Math.PI * 2);
    ctx.fill();
  } else if (icon === 'wick' || icon === 'rod' || icon === 'gaff') {
    ctx.lineWidth = Math.max(2.5, size * 0.1);
    ctx.beginPath();
    ctx.moveTo(-r * 0.32, r * 0.42);
    ctx.lineTo(r * 0.32, -r * 0.42);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(r * 0.28, -r * 0.38, r * 0.16, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Compass / wave / chain diamond
    ctx.beginPath();
    ctx.moveTo(0, -r * 0.52);
    ctx.lineTo(r * 0.45, 0);
    ctx.lineTo(0, r * 0.52);
    ctx.lineTo(-r * 0.45, 0);
    ctx.closePath();
    ctx.fill();
  }

  ctx.restore();
}

/**
 * Draw procedural Canvas2D portrait shapes for any of the 8 Harbour Captains.
 * Intentionally avoids coral and gold to preserve strict palette semantics.
 */
export function drawCaptainPortrait(ctx, captain, cx, cy, size, locked = false) {
  const r = size * 0.5;
  const p = captain.portrait;

  ctx.save();
  ctx.translate(cx, cy);

  // Medallion backdrop
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = locked ? '#1a2e33' : PALETTE.creamDeep;
  ctx.fill();
  ctx.strokeStyle = locked ? '#3b5358' : PALETTE.deepTeal;
  ctx.lineWidth = Math.max(2, size * 0.05);
  ctx.stroke();

  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, r - 2, 0, Math.PI * 2);
  ctx.clip();

  if (locked) {
    // Silhouette + simple keyhole shape
    ctx.fillStyle = '#0d2024';
    ctx.beginPath();
    ctx.arc(0, -r * 0.14, r * 0.28, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, r * 0.68, r * 0.62, r * 0.48, 0, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = PALETTE.creamDeep;
    ctx.beginPath();
    ctx.arc(0, -r * 0.05, r * 0.14, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-r * 0.07, -r * 0.02, r * 0.14, r * 0.24);
    ctx.restore();
    ctx.restore();
    return;
  }

  // Coat shoulders
  ctx.fillStyle = p.coat;
  ctx.beginPath();
  ctx.ellipse(0, r * 0.72, r * 0.74, r * 0.52, 0, Math.PI, 0);
  ctx.fill();

  // Coat trim / collar
  ctx.strokeStyle = p.trim;
  ctx.lineWidth = Math.max(2, size * 0.06);
  ctx.beginPath();
  ctx.moveTo(-r * 0.34, r * 0.32);
  ctx.lineTo(0, r * 0.62);
  ctx.lineTo(r * 0.34, r * 0.32);
  ctx.stroke();

  // Feature behind/around neck (wind scarf or bone collar)
  if (p.feature === 'wind_scarf') {
    ctx.fillStyle = '#6b3fa0';
    ctx.fillRect(-r * 0.42, r * 0.22, r * 0.84, r * 0.18);
  } else if (p.feature === 'bone_collar') {
    ctx.fillStyle = PALETTE.creamSoft;
    for (const bx of [-0.26, 0, 0.26]) {
      ctx.beginPath();
      ctx.arc(bx * r, r * 0.34, r * 0.08, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Head
  ctx.fillStyle = p.skin;
  ctx.beginPath();
  ctx.arc(0, -r * 0.06, r * 0.34, 0, Math.PI * 2);
  ctx.fill();

  // Beards
  if (p.feature === 'kelp_beard' || p.feature === 'abyss_beard') {
    ctx.fillStyle = p.feature === 'kelp_beard' ? '#2a584c' : '#12262a';
    ctx.beginPath();
    ctx.moveTo(-r * 0.32, 0);
    ctx.quadraticCurveTo(0, r * 0.68, r * 0.32, 0);
    ctx.closePath();
    ctx.fill();
  }

  // Eyes
  const eyeColor = p.eyeStyle === 'glow_teal' ? '#70e2dc' : PALETTE.inkDark;
  ctx.fillStyle = eyeColor;
  const eyeY = -r * 0.1;
  ctx.beginPath();
  ctx.arc(-r * 0.12, eyeY, r * 0.055, 0, Math.PI * 2);
  ctx.arc(r * 0.12, eyeY, r * 0.055, 0, Math.PI * 2);
  ctx.fill();

  if (p.feature === 'eyepatch') {
    ctx.fillStyle = PALETTE.inkDark;
    ctx.beginPath();
    ctx.arc(r * 0.12, eyeY, r * 0.085, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = PALETTE.inkDark;
    ctx.lineWidth = Math.max(1.5, size * 0.04);
    ctx.beginPath();
    ctx.moveTo(-r * 0.3, eyeY - r * 0.12);
    ctx.lineTo(r * 0.32, eyeY + r * 0.02);
    ctx.stroke();
  }

  // Hats / crowns
  ctx.fillStyle = p.hatColor;
  if (p.hat === 'beanie') {
    ctx.beginPath();
    ctx.arc(0, -r * 0.28, r * 0.34, Math.PI, 0);
    ctx.fill();
    if (p.feature === 'gull_feather') {
      ctx.fillStyle = PALETTE.creamSoft;
      ctx.beginPath();
      ctx.ellipse(r * 0.26, -r * 0.56, r * 0.07, r * 0.2, 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (p.hat === 'souwester') {
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.3, r * 0.48, r * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -r * 0.36, r * 0.3, Math.PI, 0);
    ctx.fill();
  } else if (p.hat === 'bicorne' || p.hat === 'admiral_bicorne' || p.hat === 'tricorne') {
    ctx.beginPath();
    ctx.moveTo(-r * 0.55, -r * 0.26);
    ctx.quadraticCurveTo(0, -r * 0.72, r * 0.55, -r * 0.26);
    ctx.closePath();
    ctx.fill();
    if (p.hat === 'admiral_bicorne') {
      ctx.fillStyle = '#87b8be';
      ctx.beginPath();
      ctx.arc(0, -r * 0.44, r * 0.07, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (p.hat === 'hood') {
    ctx.beginPath();
    ctx.arc(0, -r * 0.16, r * 0.42, Math.PI * 0.85, Math.PI * 0.15);
    ctx.fill();
  } else if (p.hat === 'helm') {
    ctx.fillRect(-r * 0.35, -r * 0.52, r * 0.7, r * 0.26);
  } else if (p.hat === 'crown_shells') {
    ctx.beginPath();
    ctx.moveTo(-r * 0.36, -r * 0.28);
    ctx.lineTo(-r * 0.24, -r * 0.62);
    ctx.lineTo(0, -r * 0.4);
    ctx.lineTo(r * 0.24, -r * 0.62);
    ctx.lineTo(r * 0.36, -r * 0.28);
    ctx.closePath();
    ctx.fill();
  }

  // Extra props
  if (p.feature === 'brass_spyglass') {
    ctx.fillStyle = '#8eb2d4';
    ctx.fillRect(r * 0.24, r * 0.12, r * 0.4, r * 0.12);
  } else if (p.feature === 'barnacles') {
    ctx.fillStyle = PALETTE.creamDeep;
    ctx.beginPath();
    ctx.arc(-r * 0.24, r * 0.1, r * 0.06, 0, Math.PI * 2);
    ctx.arc(r * 0.26, r * 0.04, r * 0.05, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
  ctx.restore();
}

/**
 * Compute interactive layout rectangles for the duel table so rendering and hit-testing match 1:1.
 */
export function computeTableLayout(state) {
  const playerCount = Math.max(1, state.playerHand.length);
  const pCardW = playerCount <= 6 ? 128 : playerCount >= 9 ? 102 : 112;
  const pCardH = playerCount <= 6 ? 176 : playerCount >= 9 ? 148 : 162;
  const pGap = playerCount <= 6 ? 12 : playerCount >= 9 ? 9 : 11;
  const pTotalW = playerCount * pCardW + (playerCount - 1) * pGap;
  const pAreaCenterX = 748;
  const pStartX = Math.round(pAreaCenterX - pTotalW * 0.5);
  const pY = playerCount <= 6 ? 566 : 580;

  const playerCardRects = state.playerHand.map((card, i) => ({
    card,
    index: i,
    x: pStartX + i * (pCardW + pGap),
    y: pY,
    w: pCardW,
    h: pCardH,
  }));

  const oppCount = Math.max(1, state.captainHand.length);
  const oCardW = oppCount <= 6 ? 96 : oppCount >= 9 ? 76 : 84;
  const oCardH = oppCount <= 6 ? 122 : oppCount >= 9 ? 104 : 112;
  const oGap = oppCount <= 6 ? 12 : oppCount >= 9 ? 8 : 10;
  const oTotalW = oppCount * oCardW + (oppCount - 1) * oGap;
  const oStartX = Math.round(pAreaCenterX + 10 - oTotalW * 0.5);
  const oY = 110;

  const captainCardRects = state.captainHand.map((card, i) => ({
    card,
    index: i,
    x: oStartX + i * (oCardW + oGap),
    y: oY,
    w: oCardW,
    h: oCardH,
  }));

  const muteBtn = { x: 1056, y: 434, w: 192, h: 28, action: 'mute' };
  const helpBtn = { x: 1056, y: 468, w: 92, h: 28, action: 'help' };
  const restartBtn = { x: 1156, y: 468, w: 92, h: 28, action: 'restart' };

  return {
    playerCardRects,
    captainCardRects,
    centerCaptainSlot: { x: 446, y: 284, w: 146, h: 178 },
    centerPlayerSlot: { x: 674, y: 284, w: 146, h: 178 },
    buttons: [muteBtn, helpBtn, restartBtn],
  };
}

function drawTableBackground(ctx, timeSec = 0) {
  const grad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  grad.addColorStop(0, PALETTE.midTeal);
  grad.addColorStop(1, PALETTE.deepTeal);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // Subtle nautical chart grid
  ctx.save();
  ctx.strokeStyle = 'rgba(246, 236, 215, 0.055)';
  ctx.lineWidth = 1;
  for (let gx = 40; gx < CANVAS_WIDTH; gx += 80) {
    ctx.beginPath();
    ctx.moveTo(gx, 0);
    ctx.lineTo(gx, CANVAS_HEIGHT);
    ctx.stroke();
  }
  for (let gy = 40; gy < CANVAS_HEIGHT; gy += 80) {
    ctx.beginPath();
    ctx.moveTo(0, gy);
    ctx.lineTo(CANVAS_WIDTH, gy);
    ctx.stroke();
  }

  // Subtle harbour swell arc
  ctx.strokeStyle = 'rgba(76, 147, 148, 0.14)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 220; x <= CANVAS_WIDTH; x += 24) {
    const y = 392 + Math.sin(x * 0.015 + timeSec * 0.9) * 8;
    if (x === 220) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.restore();
}

function drawHpBar(ctx, x, y, w, h, hp, maxHp, label) {
  const safeMax = Math.max(1, maxHp);
  const ratio = Math.max(0, Math.min(1, hp / safeMax));
  const lowHp = hp <= Math.ceil(safeMax * 0.3);

  roundRectPath(ctx, x, y, w, h, 8);
  ctx.fillStyle = PALETTE.abyssalTeal;
  ctx.fill();
  ctx.strokeStyle = PALETTE.seafoam;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  if (ratio > 0) {
    roundRectPath(ctx, x + 3, y + 3, Math.max(10, (w - 6) * ratio), h - 6, 5);
    ctx.fillStyle = lowHp ? PALETTE.coral : PALETTE.seafoam;
    ctx.fill();
  }

  ctx.font = '800 15px Georgia, "Times New Roman", serif';
  ctx.textBaseline = 'middle';
  ctx.strokeStyle = PALETTE.abyssalTeal;
  ctx.lineWidth = 3.5;
  ctx.fillStyle = PALETTE.creamSoft;
  ctx.textAlign = 'left';
  if (ctx.strokeText) ctx.strokeText(label, x + 12, y + h * 0.52);
  ctx.fillText(label, x + 12, y + h * 0.52);

  ctx.textAlign = 'right';
  if (ctx.strokeText) ctx.strokeText(`${Math.max(0, hp)} / ${maxHp} HP`, x + w - 12, y + h * 0.52);
  ctx.fillText(`${Math.max(0, hp)} / ${maxHp} HP`, x + w - 12, y + h * 0.52);
}

function drawTideAndTrumpSidebar(ctx, state, ui, timeSec) {
  const sx = 18;
  const sy = 16;
  const sw = 200;
  const sh = 768;
  const tideLevel = ui.displayTide ?? state.tide;

  // Sidebar panel
  roundRectPath(ctx, sx, sy, sw, sh, 12);
  ctx.fillStyle = 'rgba(7, 46, 51, 0.88)';
  ctx.fill();
  ctx.strokeStyle = PALETTE.seafoam;
  ctx.lineWidth = 2;
  ctx.stroke();

  // TRUMP NOW box (Gold strictly reserved for trump)
  const currentTrump = getCurrentTrump(state.trickNumber, state.captain);
  const nextTrump = getNextTrump(state.trickNumber, state.captain);
  const trumpMeta = SUIT_META[currentTrump];
  const nextMeta = SUIT_META[nextTrump];

  roundRectPath(ctx, sx + 12, sy + 12, sw - 24, 146, 10);
  ctx.fillStyle = PALETTE.creamPaper;
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 3.5;
  ctx.stroke();

  // Gold header strip
  roundRectPath(ctx, sx + 16, sy + 16, sw - 32, 24, 6);
  ctx.fillStyle = PALETTE.gold;
  ctx.fill();
  ctx.fillStyle = PALETTE.inkDark;
  ctx.font = '800 12px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TRUMP NOW', sx + sw * 0.5, sy + 28);

  drawSuitIcon(ctx, currentTrump, sx + sw * 0.5, sy + 74, 42);
  ctx.fillStyle = trumpMeta.color;
  ctx.font = '900 22px Georgia, "Times New Roman", serif';
  ctx.fillText(trumpMeta.name.toUpperCase(), sx + sw * 0.5, sy + 112);

  ctx.fillStyle = PALETTE.inkMuted;
  ctx.font = '700 12px Georgia, "Times New Roman", serif';
  ctx.fillText(`Flat 4 dmg · ${trumpMeta.powerWord}`, sx + sw * 0.5, sy + 134);

  // NEXT TRUMP strip
  roundRectPath(ctx, sx + 12, sy + 168, sw - 24, 46, 8);
  ctx.fillStyle = PALETTE.creamDeep;
  ctx.fill();
  ctx.strokeStyle = PALETTE.gold;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  drawSuitIcon(ctx, nextTrump, sx + 38, sy + 191, 22);
  ctx.fillStyle = PALETTE.inkDark;
  ctx.font = '800 12px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'left';
  const nextLabel = state.captain.fixedTrump ? 'LOCKED: STORMS' : `NEXT: ${nextMeta.name.toUpperCase()}`;
  ctx.fillText(nextLabel, sx + 56, sy + 191);

  // VERTICAL TIDE GAUGE
  const gx = sx + 16;
  const gy = sy + 228;
  const gw = sw - 32;
  const gh = 450;

  roundRectPath(ctx, gx, gy, gw, gh, 10);
  ctx.fillStyle = PALETTE.creamSoft;
  ctx.fill();
  ctx.strokeStyle = PALETTE.borderInk;
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = PALETTE.deepTeal;
  ctx.font = '800 14px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.fillText('TIDE GAUGE', gx + gw * 0.5, gy + 18);

  ctx.fillStyle = PALETTE.coral;
  ctx.font = '800 26px Georgia, "Times New Roman", serif';
  ctx.fillText(`TIDE ${state.tide}`, gx + gw * 0.5, gy + 44);

  // Gauge shaft (levels 1..13 from bottom to top)
  const shaftX = gx + 38;
  const shaftY = gy + 66;
  const shaftW = gw - 58;
  const shaftH = gh - 108;

  roundRectPath(ctx, shaftX, shaftY, shaftW, shaftH, 8);
  ctx.fillStyle = '#e5dac3';
  ctx.fill();
  ctx.strokeStyle = PALETTE.borderInk;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  const maxLevels = GAME_RULES.maxTide;
  const fillFraction = Math.min(1, tideLevel / maxLevels);
  const waterTopY = shaftY + shaftH * (1 - fillFraction);

  // Water fill inside gauge shaft
  ctx.save();
  roundRectPath(ctx, shaftX + 1, shaftY + 1, shaftW - 2, shaftH - 2, 7);
  ctx.clip();

  ctx.beginPath();
  ctx.moveTo(shaftX, waterTopY);
  for (let wx = 0; wx <= shaftW; wx += 8) {
    const wy = waterTopY + Math.sin(wx * 0.14 + timeSec * 3.2) * 3;
    ctx.lineTo(shaftX + wx, wy);
  }
  ctx.lineTo(shaftX + shaftW, shaftY + shaftH);
  ctx.lineTo(shaftX, shaftY + shaftH);
  ctx.closePath();
  ctx.fillStyle = 'rgba(13, 79, 87, 0.72)';
  ctx.fill();

  // Coral danger crest at waterline
  ctx.beginPath();
  ctx.moveTo(shaftX, waterTopY);
  for (let wx = 0; wx <= shaftW; wx += 8) {
    const wy = waterTopY + Math.sin(wx * 0.14 + timeSec * 3.2) * 3;
    ctx.lineTo(shaftX + wx, wy);
  }
  ctx.strokeStyle = PALETTE.coral;
  ctx.lineWidth = 3.5;
  ctx.stroke();
  ctx.restore();

  // Tick marks 1..12 + 13
  for (let lvl = 1; lvl <= 12; lvl++) {
    const ty = shaftY + shaftH * (1 - lvl / maxLevels);
    const drowned = lvl < state.tide;
    const imminent = lvl === state.tide;

    ctx.strokeStyle = drowned || imminent ? PALETTE.coral : PALETTE.inkMuted;
    ctx.lineWidth = imminent ? 2.4 : 1.2;
    ctx.beginPath();
    ctx.moveTo(shaftX - 5, ty);
    ctx.lineTo(shaftX + 12, ty);
    ctx.stroke();

    ctx.fillStyle = drowned || imminent ? PALETTE.coral : PALETTE.inkDark;
    ctx.font = `${imminent ? '800' : '700'} 12px Georgia, "Times New Roman", serif`;
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(lvl), shaftX - 9, ty);

  }

  ctx.fillStyle = state.captain.buoysDrown ? PALETTE.coral : PALETTE.deepTeal;
  ctx.font = '800 11.5px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    state.captain.buoysDrown ? 'BUOYS (1) DROWN!' : 'BUOY (1): SAFE',
    gx + gw * 0.5,
    gy + gh - 18,
  );

  // Bottom Round & Relics box
  roundRectPath(ctx, sx + 12, sy + 690, sw - 24, 64, 8);
  ctx.fillStyle = 'rgba(246, 236, 215, 0.12)';
  ctx.fill();
  ctx.strokeStyle = PALETTE.seafoam;
  ctx.lineWidth = 1.4;
  ctx.stroke();

  ctx.fillStyle = PALETTE.creamPaper;
  ctx.font = '800 16px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.fillText(`ROUND ${state.round}`, sx + sw * 0.5, sy + 712);

  ctx.fillStyle = PALETTE.creamDeep;
  ctx.font = '700 12px Georgia, "Times New Roman", serif';
  ctx.fillText(
    `Relics: ${state.relicIds.length} · Deck: ${state.shoe.length}`,
    sx + sw * 0.5,
    sy + 736,
  );
}

function drawCaptainHeader(ctx, state) {
  const x = 236;
  const y = 16;
  const w = 1024;
  const h = 84;

  roundRectPath(ctx, x, y, w, h, 12);
  ctx.fillStyle = 'rgba(7, 46, 51, 0.88)';
  ctx.fill();
  ctx.strokeStyle = PALETTE.seafoam;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  drawCaptainPortrait(ctx, state.captain, x + 46, y + 42, 66, false);

  ctx.fillStyle = PALETTE.creamPaper;
  ctx.font = '800 22px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`#${state.captain.rank} ${state.captain.name}`, x + 90, y + 26);

  ctx.fillStyle = PALETTE.creamDeep;
  ctx.font = '700 14px Georgia, "Times New Roman", serif';
  ctx.fillText(`Rule: ${state.captain.ruleDesc}`, x + 90, y + 56);

  // Captain HP Bar + Trick counter
  drawHpBar(ctx, x + 650, y + 14, 356, 32, state.captainHp, state.captainMaxHp, 'CAPTAIN HP');

  ctx.fillStyle = PALETTE.creamPaper;
  ctx.font = '800 15px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'right';
  ctx.fillText(`CAPTAIN TRICKS: ${state.captainTricks}`, x + 1004, y + 64);
}

function drawCenterTrickArena(ctx, state, layout, ui) {
  const ax = 236;
  const ay = 232;
  const aw = 796;
  const ah = 274;

  roundRectPath(ctx, ax, ay, aw, ah, 14);
  ctx.fillStyle = 'rgba(23, 106, 115, 0.55)';
  ctx.fill();
  ctx.strokeStyle = PALETTE.seafoam;
  ctx.lineWidth = 2;
  ctx.stroke();

  const currentTrump = getCurrentTrump(state.trickNumber, state.captain);

  // Trick score banner at top of arena
  roundRectPath(ctx, ax + 18, ay + 12, aw - 36, 32, 8);
  ctx.fillStyle = PALETTE.abyssalTeal;
  ctx.fill();
  ctx.fillStyle = PALETTE.creamPaper;
  ctx.font = '800 17px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`TRICK ${state.trickNumber + 1}`, ax + 32, ay + 28);

  ctx.textAlign = 'center';
  ctx.fillText(
    `SCORE  YOU ${state.playerTricks}  —  ${state.captainTricks} ${state.captain.name.toUpperCase()}`,
    ax + aw * 0.5,
    ay + 28,
  );

  ctx.textAlign = 'right';
  const turnLabel =
    ui.phase === 'awaiting_ai'
      ? 'CAPTAIN RESPONDING...'
      : ui.phase === 'trick_pause'
        ? 'TRICK RESOLVED'
        : state.leadCard
          ? `FOLLOW ${SUIT_META[state.leadCard.suit].name.toUpperCase()}`
          : 'YOUR LEAD';
  ctx.fillStyle = PALETTE.creamSoft;
  ctx.fillText(turnLabel, ax + aw - 32, ay + 28);

  // Slot labels + slots
  const cSlot = layout.centerCaptainSlot;
  const pSlot = layout.centerPlayerSlot;

  const drawSlotFrame = (slot, label) => {
    roundRectPath(ctx, slot.x, slot.y, slot.w, slot.h, 10);
    ctx.fillStyle = 'rgba(7, 46, 51, 0.52)';
    ctx.fill();
    ctx.save();
    ctx.setLineDash([7, 5]);
    ctx.strokeStyle = 'rgba(246, 236, 215, 0.35)';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.restore();

    ctx.fillStyle = 'rgba(246, 236, 215, 0.58)';
    ctx.font = '700 13px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, slot.x + slot.w * 0.5, slot.y + slot.h * 0.5);
  };

  drawSlotFrame(cSlot, 'CAPTAIN');
  drawSlotFrame(pSlot, 'YOU');

  const playedCaptain = ui.displayCaptainCard ?? (state.leader === 'captain' ? state.leadCard : null);
  const playedPlayer = ui.displayPlayerCard ?? (state.leader === 'player' ? state.leadCard : null);
  const displayTrump = ui.displayTrump ?? currentTrump;

  if (playedCaptain) {
    drawCard(ctx, playedCaptain, cSlot, {
      isTrump: playedCaptain.suit === displayTrump,
      showWaterline: false,
      leadBadge: ui.displayLeader ? ui.displayLeader === 'captain' : state.leader === 'captain',
      winnerBadge: ui.displayWinner === 'captain',
    });
  }
  if (playedPlayer) {
    drawCard(ctx, playedPlayer, pSlot, {
      isTrump: playedPlayer.suit === displayTrump,
      showWaterline: false,
      leadBadge: ui.displayLeader ? ui.displayLeader === 'player' : state.leader === 'player',
      winnerBadge: ui.displayWinner === 'player',
    });
  }

  // Big gold TRUMP banner when triggered in trick clash
  if (ui.trumpBanner) {
    const bw = 176;
    const bx = ax + aw * 0.5 - bw * 0.5;
    const by = ay + 48;
    roundRectPath(ctx, bx, by, bw, 36, 8);
    ctx.fillStyle = PALETTE.gold;
    ctx.fill();
    ctx.strokeStyle = PALETTE.inkDark;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = PALETTE.inkDark;
    ctx.font = '900 17px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ui.trumpBanner, ax + aw * 0.5, by + 19);
  }

  // VS divider
  ctx.fillStyle = PALETTE.creamDeep;
  ctx.font = '800 18px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('VS', (cSlot.x + cSlot.w + pSlot.x) * 0.5, cSlot.y + cSlot.h * 0.5);

  // High-contrast status line pill at bottom of arena
  roundRectPath(ctx, ax + 24, ay + ah - 42, aw - 48, 38, 7);
  ctx.fillStyle = 'rgba(7, 46, 51, 0.85)';
  ctx.fill();
  ctx.fillStyle = PALETTE.creamSoft;
  ctx.font = '900 21px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.fillText(ui.statusLine || 'Play a card to start the trick.', ax + aw * 0.5, ay + ah - 22);
}

function drawSideRulesPanel(ctx, layout, ui) {
  const x = 1044;
  const y = 236;
  const w = 216;
  const h = 266;

  roundRectPath(ctx, x, y, w, h, 12);
  ctx.fillStyle = 'rgba(7, 46, 51, 0.88)';
  ctx.fill();
  ctx.strokeStyle = PALETTE.seafoam;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  ctx.fillStyle = PALETTE.creamPaper;
  ctx.font = '800 14px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('SUIT POWERS', x + 14, y + 20);

  let ry = y + 46;
  for (const suitId of SUIT_ORDER) {
    const meta = SUIT_META[suitId];
    drawSuitIcon(ctx, suitId, x + 24, ry, 17);
    ctx.fillStyle = PALETTE.creamPaper;
    ctx.font = '800 12px Georgia, "Times New Roman", serif';
    ctx.fillText(`${meta.powerWord}:`, x + 40, ry);
    ctx.fillStyle = PALETTE.creamDeep;
    ctx.font = '600 11.5px Georgia, "Times New Roman", serif';
    ctx.fillText(meta.powerDesc.replace('Win: ', ''), x + 94, ry);
    ry += 25;
  }

  ctx.strokeStyle = 'rgba(246, 236, 215, 0.18)';
  ctx.beginPath();
  ctx.moveTo(x + 14, y + 148);
  ctx.lineTo(x + w - 14, y + 148);
  ctx.stroke();

  ctx.fillStyle = PALETTE.creamDeep;
  ctx.font = '700 11.5px Georgia, "Times New Roman", serif';
  ctx.fillText('Click or 1-9: Play card', x + 14, y + 166);
  ctx.fillText('H: Help   M: Mute   R: Reset', x + 14, y + 184);

  for (const btn of layout.buttons) {
    const isHov = ui.hoveredButton === btn.action;
    roundRectPath(ctx, btn.x, btn.y, btn.w, btn.h, 6);
    ctx.fillStyle = isHov ? PALETTE.seafoam : PALETTE.deepTeal;
    ctx.fill();
    ctx.strokeStyle = PALETTE.creamPaper;
    ctx.lineWidth = 1.3;
    ctx.stroke();
    ctx.fillStyle = PALETTE.creamSoft;
    ctx.font = '800 12px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const label =
      btn.action === 'mute'
        ? ui.muted
          ? 'SOUND: OFF (M)'
          : 'SOUND: ON (M)'
        : btn.action === 'help'
          ? 'HELP (H)'
          : 'RESET (R)';
    ctx.fillText(label, btn.x + btn.w * 0.5, btn.y + btn.h * 0.54);
  }
}

function drawPlayerFooter(ctx, state, layout, ui) {
  const bx = 236;
  const by = 514;
  const bw = 1024;
  const bh = 48;

  roundRectPath(ctx, bx, by, bw, bh, 10);
  ctx.fillStyle = 'rgba(7, 46, 51, 0.88)';
  ctx.fill();
  ctx.strokeStyle = PALETTE.seafoam;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  drawHpBar(ctx, bx + 12, by + 8, 360, 32, state.playerHp, state.playerMaxHp, 'YOUR HP');

  ctx.fillStyle = PALETTE.creamPaper;
  ctx.font = '800 15px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(`YOUR TRICKS: ${state.playerTricks}`, bx + 392, by + 24);

  const followSuitName = state.leadCard ? SUIT_META[state.leadCard.suit].name : null;
  const legalCards = getLegalCards(state.playerHand, state.leadCard);
  const legalIds = new Set(legalCards.map((c) => c.id));
  const mustFollow = Boolean(followSuitName && legalCards.length < state.playerHand.length);

  ctx.textAlign = 'right';
  ctx.fillStyle = mustFollow ? PALETTE.creamSoft : PALETTE.creamDeep;
  ctx.font = '800 14px Georgia, "Times New Roman", serif';
  ctx.fillText(
    mustFollow
      ? `MUST FOLLOW ${followSuitName.toUpperCase()}`
      : state.freeDrownsRemaining > 0
        ? `Free Drown Shield: ${state.freeDrownsRemaining}`
        : 'Pick a card (Click or 1-9)',
    bx + bw - 16,
    by + 24,
  );

  // Player Hand (large bottom cards)
  const currentTrump = getCurrentTrump(state.trickNumber, state.captain);
  const canPlay = state.status === 'playing' && ui.phase === 'player_turn';

  for (const item of layout.playerCardRects) {
    const isLegal = canPlay ? legalIds.has(item.card.id) : false;
    drawCard(ctx, item.card, item, {
      isTrump: item.card.suit === currentTrump,
      isLegal: canPlay ? isLegal : true,
      dimIllegal: canPlay && !isLegal,
      hovered: (canPlay && isLegal && ui.hoveredCardId === item.card.id) || (Boolean(ui.allowFrozenHover) && ui.hoveredCardId === item.card.id),
      tide: state.tide,
      captain: state.captain,
      isPlayerCard: true,
      keyHint: item.index + 1,
    });
  }
}

function drawEffectsLayer(ctx, ui) {
  // Animated sinking drowned cards during tide_drown phase
  if (Array.isArray(ui.drownGhosts)) {
    for (const ghost of ui.drownGhosts) {
      const t = Math.max(0, Math.min(1, ghost.progress ?? 0));
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - t * 0.88);
      const rect = {
        x: ghost.x,
        y: ghost.y + t * 28,
        w: ghost.w,
        h: ghost.h,
      };
      drawCard(ctx, ghost.card, rect, {
        isTrump: false,
        showWaterline: true,
        tide: ghost.tideAfter ?? 13,
        captain: ghost.captain,
        isPlayerCard: ghost.isPlayer,
      });
      ctx.restore();
    }
  }

  // Damage & Heal splashes
  if (Array.isArray(ui.splashes)) {
    for (const s of ui.splashes) {
      const t = Math.max(0, Math.min(1, s.progress ?? 0));
      const alpha = 1 - Math.pow(t, 1.5);
      const isDamage = s.kind === 'damage';
      const ringRadius = 18 + t * 44;

      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.strokeStyle = isDamage ? PALETTE.coral : PALETTE.seafoam;
      ctx.lineWidth = 3 * (1 - t * 0.6);
      ctx.beginPath();
      ctx.arc(s.x, s.y - t * 26, ringRadius, 0, Math.PI * 2);
      ctx.stroke();

      // Droplet burst particles
      for (let i = 0; i < 6; i++) {
        const angle = (Math.PI * 2 * i) / 6 + (s.seedOffset ?? 0);
        const dist = 14 + t * 38;
        ctx.fillStyle = isDamage ? PALETTE.coral : PALETTE.creamSoft;
        ctx.beginPath();
        ctx.arc(s.x + Math.cos(angle) * dist, s.y - t * 22 + Math.sin(angle) * dist, 4 * (1 - t * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }

      // Floating pill label
      const pw = Math.max(96, s.text.length * 11 + 24);
      const ph = 30;
      const px = s.x - pw * 0.5;
      const py = s.y - t * 32 - ph * 0.5;
      roundRectPath(ctx, px, py, pw, ph, 8);
      ctx.fillStyle = isDamage ? PALETTE.coral : PALETTE.deepTeal;
      ctx.fill();
      ctx.strokeStyle = PALETTE.creamSoft;
      ctx.lineWidth = 1.6;
      ctx.stroke();

      ctx.fillStyle = PALETTE.creamSoft;
      ctx.font = '800 15px Georgia, "Times New Roman", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(s.text, s.x, py + ph * 0.54);
      ctx.restore();
    }
  }

  // Round deal banner
  if (ui.roundBanner) {
    ctx.save();
    roundRectPath(ctx, 410, 342, 460, 56, 12);
    ctx.fillStyle = PALETTE.creamPaper;
    ctx.fill();
    ctx.strokeStyle = PALETTE.deepTeal;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = PALETTE.deepTeal;
    ctx.font = '900 20px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ui.roundBanner, 640, 371);
    ctx.restore();
  }
}

/**
 * Render the complete TIDEBOUND battle table screen.
 */
export function renderTable(ctx, state, ui = {}, timeSec = 0) {
  const layout = computeTableLayout(state);
  drawTableBackground(ctx, timeSec);
  drawTideAndTrumpSidebar(ctx, state, ui, timeSec);
  drawCaptainHeader(ctx, state);

  // Opponent hand (face-up top)
  const currentTrump = getCurrentTrump(state.trickNumber, state.captain);
  for (const item of layout.captainCardRects) {
    drawCard(ctx, item.card, item, {
      isTrump: item.card.suit === currentTrump,
      isLegal: true,
      dimIllegal: false,
      tide: state.tide,
      captain: state.captain,
      isPlayerCard: false,
    });
  }

  // Optional small TIDEBOUND title plaque in cover shot open flank
  if (ui.coverTitleBadge) {
    const bx = 236;
    const by = 112;
    const bw = 204;
    const bh = 112;
    roundRectPath(ctx, bx, by, bw, bh, 12);
    ctx.fillStyle = PALETTE.creamPaper;
    ctx.fill();
    ctx.strokeStyle = PALETTE.deepTeal;
    ctx.lineWidth = 3;
    ctx.stroke();

    drawSuitIcon(ctx, 'shells', bx + 38, by + 34, 24);
    drawSuitIcon(ctx, 'anchors', bx + 78, by + 34, 24);
    drawSuitIcon(ctx, 'lanterns', bx + 126, by + 34, 24);
    drawSuitIcon(ctx, 'storms', bx + 166, by + 34, 24);

    ctx.fillStyle = PALETTE.deepTeal;
    ctx.font = '900 24px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(ui.coverTitleBadge, bx + bw * 0.5, by + 68);

    ctx.fillStyle = PALETTE.inkMuted;
    ctx.font = '800 13px Georgia, "Times New Roman", serif';
    ctx.fillText(`CAPTAIN ${state.captain.rank} / ${CAPTAINS.length}`, bx + bw * 0.5, by + 94);
  }

  drawCenterTrickArena(ctx, state, layout, ui);
  drawSideRulesPanel(ctx, layout, ui);
  drawPlayerFooter(ctx, state, layout, ui);
  drawEffectsLayer(ctx, ui);

  return layout;
}

/**
 * Compute title screen hitboxes for PLAY button and captain ladder cards.
 */
export function computeTitleLayout() {
  const captainCards = CAPTAINS.map((captain, idx) => ({
    captain,
    index: idx,
    x: 52 + idx * 148,
    y: 414,
    w: 138,
    h: 196,
  }));
  const playBtn = { x: 470, y: 696, w: 340, h: 74, action: 'play' };
  return { captainCards, playBtn };
}

/**
 * Render the TIDEBOUND title screen with suit crest, 3-line rules, 8-captain ladder, owned relics, and PLAY CTA.
 */
export function renderTitleScreen(ctx, ladder, hoveredAction = null, timeSec = 0) {
  const layout = computeTitleLayout();
  drawTableBackground(ctx, timeSec);

  // Decorative rising tide at bottom
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(0, 738);
  for (let x = 0; x <= CANVAS_WIDTH; x += 24) {
    ctx.lineTo(x, 738 + Math.sin(x * 0.015 + timeSec * 1.4) * 6);
  }
  ctx.lineTo(CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.lineTo(0, CANVAS_HEIGHT);
  ctx.closePath();
  ctx.fillStyle = 'rgba(7, 46, 51, 0.72)';
  ctx.fill();
  ctx.strokeStyle = PALETTE.coral;
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.restore();

  // Cream masthead card with huge TIDEBOUND + 3 crisp rule lines
  roundRectPath(ctx, 110, 22, 1060, 218, 16);
  ctx.fillStyle = PALETTE.creamPaper;
  ctx.fill();
  ctx.strokeStyle = PALETTE.borderInk;
  ctx.lineWidth = 3;
  ctx.stroke();

  drawSuitIcon(ctx, 'shells', 210, 78, 52);
  drawSuitIcon(ctx, 'anchors', 286, 78, 52);
  drawSuitIcon(ctx, 'lanterns', 994, 78, 52);
  drawSuitIcon(ctx, 'storms', 1070, 78, 52);

  ctx.fillStyle = PALETTE.deepTeal;
  ctx.font = '900 72px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TIDEBOUND', CANVAS_WIDTH * 0.5, 78);

  ctx.fillStyle = PALETTE.inkDark;
  ctx.font = '700 16px Georgia, "Times New Roman", serif';
  ctx.fillText('1. Follow lead suit if able · Rotating Gold TRUMP beats non-trump for flat 4 dmg.', CANVAS_WIDTH * 0.5, 146);
  ctx.fillText('2. Winner raises Tide (+1): every card in BOTH hands below Tide DROWNS (-1 HP) · Value 1 BUOY is safe.', CANVAS_WIDTH * 0.5, 174);
  ctx.fillText('3. Suit Powers on Win — Shells: HEAL 2 · Anchors: HOLD Tide · Lanterns: +2 Dmg · Storms: +1 Extra Tide.', CANVAS_WIDTH * 0.5, 202);

  // Three crisp pillar cards
  const pillars = [
    {
      title: 'ROTATING TRUMP',
      body: 'Shells > Anchors > Lanterns > Storms.\nTrump beats non-trump (flat 4 dmg).',
      suit: 'shells',
      isTrumpCard: true,
    },
    {
      title: 'RISING HARBOUR TIDE',
      body: 'Tide starts at 2 and climbs per trick.\nHold Anchors or Buoys to survive floods.',
      suit: 'lanterns',
      isTrumpCard: false,
    },
    {
      title: '8 CAPTAINS & RELICS',
      body: 'Unlock 8 Harbour Captains sequentially.\nDraft 1-of-3 stackable relics each win.',
      suit: 'anchors',
      isTrumpCard: false,
    },
  ];
  pillars.forEach((p, idx) => {
    const px = 86 + idx * 380;
    const py = 254;
    roundRectPath(ctx, px, py, 348, 122, 12);
    ctx.fillStyle = PALETTE.creamSoft;
    ctx.fill();
    ctx.strokeStyle = p.isTrumpCard ? PALETTE.gold : PALETTE.seafoam;
    ctx.lineWidth = p.isTrumpCard ? 3 : 2;
    ctx.stroke();

    drawSuitIcon(ctx, p.suit, px + 36, py + 38, 34);
    ctx.fillStyle = PALETTE.deepTeal;
    ctx.font = '800 17px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'left';
    ctx.fillText(p.title, px + 64, py + 38);

    ctx.fillStyle = PALETTE.inkDark;
    ctx.font = '600 14.5px Georgia, "Times New Roman", serif';
    const lines = p.body.split('\n');
    ctx.fillText(lines[0], px + 18, py + 74);
    ctx.fillText(lines[1], px + 18, py + 98);
  });

  // 8-Captain Ladder Strip
  ctx.fillStyle = PALETTE.creamPaper;
  ctx.font = '800 16px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.fillText('HARBOUR CAPTAINS LADDER — SELECT AN UNLOCKED OPPONENT', CANVAS_WIDTH * 0.5, 396);

  for (const item of layout.captainCards) {
    const unlocked = isCaptainUnlocked(ladder, item.index);
    const selected = ladder.selectedIndex === item.index;
    const defeated = ladder.defeatedIndices.includes(item.index);
    const hov = hoveredAction === `captain:${item.index}`;

    roundRectPath(ctx, item.x, item.y, item.w, item.h, 10);
    ctx.fillStyle = selected ? PALETTE.creamPaper : unlocked ? PALETTE.creamDeep : '#103136';
    ctx.fill();
    ctx.strokeStyle = selected ? PALETTE.seafoam : hov && unlocked ? PALETTE.creamSoft : PALETTE.borderInk;
    ctx.lineWidth = selected ? 3.5 : 1.8;
    ctx.stroke();

    drawCaptainPortrait(ctx, item.captain, item.x + item.w * 0.5, item.y + 52, 68, !unlocked);

    ctx.fillStyle = unlocked ? PALETTE.inkDark : '#89acb1';
    ctx.font = '800 13px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.fillText(`#${item.captain.rank} ${item.captain.name}`, item.x + item.w * 0.5, item.y + 106);

    ctx.font = '800 13.5px Georgia, "Times New Roman", serif';
    ctx.fillStyle = unlocked ? PALETTE.deepTeal : '#6d9196';
    ctx.fillText(`${item.captain.maxHp} HP`, item.x + item.w * 0.5, item.y + 128);

    ctx.font = '700 11.5px Georgia, "Times New Roman", serif';
    ctx.fillStyle = unlocked ? PALETTE.inkMuted : '#6d9196';
    ctx.fillText(item.captain.ruleShort, item.x + item.w * 0.5, item.y + 150);

    if (defeated) {
      ctx.fillStyle = PALETTE.deepTeal;
      ctx.font = '800 12.5px Georgia, "Times New Roman", serif';
      ctx.fillText('CLEARED', item.x + item.w * 0.5, item.y + 174);
    } else if (!unlocked) {
      ctx.fillStyle = '#6d9196';
      ctx.font = '800 12.5px Georgia, "Times New Roman", serif';
      ctx.fillText('LOCKED', item.x + item.w * 0.5, item.y + 174);
    } else if (selected) {
      ctx.fillStyle = PALETTE.deepTeal;
      ctx.font = '800 12.5px Georgia, "Times New Roman", serif';
      ctx.fillText('READY', item.x + item.w * 0.5, item.y + 174);
    }
  }

  // Owned Relics Tray Bar
  roundRectPath(ctx, 180, 626, 920, 52, 10);
  ctx.fillStyle = 'rgba(7, 46, 51, 0.88)';
  ctx.fill();
  ctx.strokeStyle = PALETTE.seafoam;
  ctx.lineWidth = 1.8;
  ctx.stroke();

  if (ladder.relicIds.length > 0) {
    const owned = ladder.relicIds.map((id) => getRelicById(id)).filter(Boolean);
    ctx.fillStyle = PALETTE.creamPaper;
    ctx.font = '800 14px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'left';
    ctx.fillText(`OWNED RELICS (${owned.length}):`, 200, 652);

    let rx = 382;
    for (const relic of owned.slice(0, 4)) {
      drawRelicIcon(ctx, relic, rx, 652, 30);
      ctx.fillStyle = PALETTE.creamSoft;
      ctx.font = '700 13.5px Georgia, "Times New Roman", serif';
      ctx.fillText(relic.shortText, rx + 22, 652);
      rx += 172;
    }
  } else {
    ctx.fillStyle = PALETTE.creamDeep;
    ctx.font = '700 14.5px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.fillText('OWNED RELICS: None yet — Defeat captains to draft stackable Harbour Relics!', CANVAS_WIDTH * 0.5, 652);
  }

  // PLAY button
  const btn = layout.playBtn;
  const playHov = hoveredAction === 'play';
  roundRectPath(ctx, btn.x, btn.y, btn.w, btn.h, 14);
  ctx.fillStyle = playHov ? PALETTE.creamSoft : PALETTE.creamPaper;
  ctx.fill();
  ctx.strokeStyle = PALETTE.seafoam;
  ctx.lineWidth = 4;
  ctx.stroke();

  const chosen = CAPTAINS[ladder.selectedIndex] ?? CAPTAINS[0];
  ctx.fillStyle = PALETTE.deepTeal;
  ctx.font = '900 30px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.fillText('PLAY DUEL', btn.x + btn.w * 0.5, btn.y + 29);

  ctx.fillStyle = PALETTE.inkMuted;
  ctx.font = '700 14px Georgia, "Times New Roman", serif';
  ctx.fillText(`vs #${chosen.rank} ${chosen.name} (${chosen.maxHp} HP)`, btn.x + btn.w * 0.5, btn.y + 56);

  return layout;
}

/**
 * Render Help overlay modal toggled with H.
 */
export function renderHelpOverlay(ctx, state) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 22, 26, 0.78)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  const x = 180;
  const y = 76;
  const w = 920;
  const h = 648;
  roundRectPath(ctx, x, y, w, h, 16);
  ctx.fillStyle = PALETTE.creamPaper;
  ctx.fill();
  ctx.strokeStyle = PALETTE.deepTeal;
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = PALETTE.deepTeal;
  ctx.font = '900 30px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.fillText('TIDEBOUND — HARBOUR FIELD GUIDE', CANVAS_WIDTH * 0.5, y + 44);

  const ownedText =
    state.relicIds.length > 0
      ? state.relicIds.map((id) => getRelicById(id)?.shortText ?? id).join(', ')
      : 'None yet (win a duel to draft 1 of 3 relics)';

  const lines = [
    '1. TRICKS: Follow lead suit if able. Higher same-suit wins; Gold TRUMP beats non-trump; off-suit non-trump loses.',
    '2. DAMAGE: Same-suit winner deals value margin (min 1). Trump cut deals flat 4. Off-suit loss deals 1.',
    '3. SUIT POWERS: Shells heal 2 HP · Anchors stop Tide rise · Lanterns deal +2 dmg · Storms raise Tide +1 extra.',
    '4. RISING TIDE: Starts at 2. Winner raises Tide +1. Every card in BOTH hands below Tide DROWNS (-1 HP, discarded).',
    '5. BUOYS: Value 1 cards are BUOYS and never drown (except against Captain #4 Old Marrow).',
    '6. HANDS: When either hand empties, Tide resets to start and fresh hands deal (Round +1).',
    `7. CURRENT CAPTAIN (#${state.captain.rank} ${state.captain.name}): ${state.captain.ruleDesc}`,
    `8. YOUR RELICS: ${ownedText}`,
    'CONTROLS: Click card or press 1-9 to play · H Help · M Mute · R Restart Duel.',
  ];

  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.inkDark;
  ctx.font = '700 15px Georgia, "Times New Roman", serif';
  let ly = y + 96;
  for (const line of lines) {
    ctx.fillText(line, x + 34, ly, w - 68);
    ly += 52;
  }

  ctx.fillStyle = PALETTE.deepTeal;
  ctx.font = '800 17px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.fillText('Press H or click anywhere to return to the table', CANVAS_WIDTH * 0.5, y + h - 32);
  ctx.restore();
}

function drawStatPills(ctx, x, y, w, items) {
  const gap = 16;
  const cardW = (w - gap * (items.length - 1)) / items.length;
  items.forEach((item, idx) => {
    const cx = x + idx * (cardW + gap);
    roundRectPath(ctx, cx, y, cardW, 56, 10);
    ctx.fillStyle = PALETTE.creamSoft;
    ctx.fill();
    ctx.strokeStyle = item.danger ? PALETTE.coral : PALETTE.seafoam;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = PALETTE.inkMuted;
    ctx.font = '800 12px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(item.label, cx + cardW * 0.5, y + 18);

    ctx.fillStyle = item.danger ? PALETTE.coral : PALETTE.deepTeal;
    ctx.font = '900 19px Georgia, "Times New Roman", serif';
    ctx.fillText(item.value, cx + cardW * 0.5, y + 40);
  });
}

/**
 * Render Victory (with 1-of-3 Relic Draft) or Defeat overlay and return clickable button hitboxes.
 */
export function renderEndOverlay(ctx, state, hoveredAction = null, relicChoices = []) {
  ctx.save();
  ctx.fillStyle = 'rgba(4, 22, 26, 0.80)';
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  const isWin = state.status === 'win';
  const showDraft = isWin && Array.isArray(relicChoices) && relicChoices.length > 0;
  const isFinalBoss = isWin && state.captain.index === CAPTAINS.length - 1;
  const playerDrowned = state.playerDrownedTotal ?? 0;
  const captainDrowned = state.captainDrownedTotal ?? 0;
  const playerDmg = state.playerDamageDealt ?? 0;
  const captainDmg = state.captainDamageDealt ?? 0;

  if (showDraft) {
    const x = 130;
    const y = 74;
    const w = 1020;
    const h = 652;

    roundRectPath(ctx, x, y, w, h, 18);
    ctx.fillStyle = PALETTE.creamPaper;
    ctx.fill();
    ctx.strokeStyle = PALETTE.deepTeal;
    ctx.lineWidth = 4;
    ctx.stroke();

    ctx.fillStyle = PALETTE.deepTeal;
    ctx.font = '900 38px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.fillText(
      isFinalBoss ? 'HARBOUR CHAMPION — ADMIRAL SUNK!' : `CAPTAIN SUNK — ${state.captain.name.toUpperCase()}`,
      CANVAS_WIDTH * 0.5,
      y + 52,
    );

    drawStatPills(ctx, x + 50, y + 84, w - 100, [
      { label: 'TRICKS WON', value: `${state.playerTricks} — ${state.captainTricks}` },
      { label: 'CARDS DROWNED', value: `You ${playerDrowned} · Capt ${captainDrowned}` },
      { label: 'DAMAGE DEALT', value: `${playerDmg} HP` },
    ]);

    ctx.fillStyle = PALETTE.deepTeal;
    ctx.font = '800 19px Georgia, "Times New Roman", serif';
    ctx.fillText('DRAFT 1 OF 3 HARBOUR RELICS (Click card or press 1-3)', CANVAS_WIDTH * 0.5, y + 170);

    const buttons = [];
    const cardW = 292;
    const cardH = 314;
    const gap = 26;
    const startX = x + (w - (cardW * 3 + gap * 2)) * 0.5;
    const cardY = y + 196;

    relicChoices.forEach((relic, idx) => {
      const rx = startX + idx * (cardW + gap);
      const action = `pick_relic:${idx}`;
      const hov = hoveredAction === action;

      roundRectPath(ctx, rx, cardY, cardW, cardH, 14);
      ctx.fillStyle = hov ? PALETTE.creamSoft : PALETTE.creamDeep;
      ctx.fill();
      ctx.strokeStyle = hov ? PALETTE.seafoam : PALETTE.borderInk;
      ctx.lineWidth = hov ? 3.5 : 2;
      ctx.stroke();

      roundRectPath(ctx, rx + 14, cardY + 14, 32, 26, 6);
      ctx.fillStyle = PALETTE.deepTeal;
      ctx.fill();
      ctx.fillStyle = PALETTE.creamSoft;
      ctx.font = '800 14px Georgia, "Times New Roman", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(idx + 1), rx + 30, cardY + 27);

      drawRelicIcon(ctx, relic, rx + cardW * 0.5, cardY + 76, 68);

      ctx.fillStyle = PALETTE.deepTeal;
      ctx.font = '800 20px Georgia, "Times New Roman", serif';
      ctx.fillText(relic.name, rx + cardW * 0.5, cardY + 138);

      roundRectPath(ctx, rx + 24, cardY + 158, cardW - 48, 32, 7);
      ctx.fillStyle = relic.color || PALETTE.deepTeal;
      ctx.fill();
      ctx.fillStyle = PALETTE.creamSoft;
      ctx.font = '800 14px Georgia, "Times New Roman", serif';
      ctx.fillText(relic.shortText, rx + cardW * 0.5, cardY + 174);

      ctx.fillStyle = PALETTE.inkDark;
      ctx.font = '600 14.5px Georgia, "Times New Roman", serif';
      const words = relic.desc.split(' ');
      let line = '';
      let lineY = cardY + 216;
      for (const word of words) {
        const test = line ? `${line} ${word}` : word;
        if (test.length > 29) {
          ctx.fillText(line, rx + cardW * 0.5, lineY);
          line = word;
          lineY += 21;
        } else {
          line = test;
        }
      }
      if (line) ctx.fillText(line, rx + cardW * 0.5, lineY);

      roundRectPath(ctx, rx + 34, cardY + cardH - 46, cardW - 68, 32, 7);
      ctx.fillStyle = hov ? PALETTE.seafoam : PALETTE.deepTeal;
      ctx.fill();
      ctx.fillStyle = PALETTE.creamSoft;
      ctx.font = '800 14px Georgia, "Times New Roman", serif';
      ctx.fillText(
        isFinalBoss ? 'CLAIM RELIC' : 'DRAFT & SAIL NEXT',
        rx + cardW * 0.5,
        cardY + cardH - 29,
      );

      buttons.push({ x: rx, y: cardY, w: cardW, h: cardH, action });
    });

    const titleBtn = { x: CANVAS_WIDTH * 0.5 - 126, y: y + h - 74, w: 252, h: 48, action: 'to_title' };
    const titleHov = hoveredAction === 'to_title';
    roundRectPath(ctx, titleBtn.x, titleBtn.y, titleBtn.w, titleBtn.h, 10);
    ctx.fillStyle = titleHov ? PALETTE.seafoam : PALETTE.deepTeal;
    ctx.fill();
    ctx.strokeStyle = PALETTE.borderInk;
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = PALETTE.creamSoft;
    ctx.font = '800 16px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('RETURN TO LADDER', titleBtn.x + titleBtn.w * 0.5, titleBtn.y + titleBtn.h * 0.52);

    buttons.push(titleBtn);
    ctx.restore();
    return { buttons };
  }

  const x = 220;
  const y = 132;
  const w = 840;
  const h = 536;

  roundRectPath(ctx, x, y, w, h, 18);
  ctx.fillStyle = PALETTE.creamPaper;
  ctx.fill();
  ctx.strokeStyle = isWin ? PALETTE.deepTeal : PALETTE.coral;
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = isWin ? PALETTE.deepTeal : PALETTE.coral;
  ctx.font = '900 42px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    isWin ? (isFinalBoss ? 'HARBOUR CHAMPION' : 'CAPTAIN SUNK!') : 'VESSEL SUNK — DEFEATED',
    CANVAS_WIDTH * 0.5,
    y + 58,
  );

  // Captain attribution card (portrait + rule of captain who beat you or was sunk)
  roundRectPath(ctx, x + 70, y + 98, w - 140, 96, 12);
  ctx.fillStyle = PALETTE.creamDeep;
  ctx.fill();
  ctx.strokeStyle = isWin ? PALETTE.seafoam : PALETTE.coral;
  ctx.lineWidth = 2;
  ctx.stroke();

  drawCaptainPortrait(ctx, state.captain, x + 132, y + 146, 72, false);
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.inkDark;
  ctx.font = '800 21px Georgia, "Times New Roman", serif';
  ctx.fillText(
    isWin
      ? `Sunk #${state.captain.rank} ${state.captain.name} in ${state.trickNumber} tricks`
      : `Sunk by #${state.captain.rank} ${state.captain.name} (Round ${state.round})`,
    x + 184,
    y + 132,
  );
  ctx.fillStyle = PALETTE.inkMuted;
  ctx.font = '700 15px Georgia, "Times New Roman", serif';
  ctx.fillText(`Captain Rule: ${state.captain.ruleDesc}`, x + 184, y + 162);

  drawStatPills(ctx, x + 70, y + 220, w - 140, [
    { label: 'TRICKS WON', value: `${state.playerTricks} — ${state.captainTricks}` },
    { label: 'CARDS DROWNED', value: `You ${playerDrowned} · Capt ${captainDrowned}`, danger: !isWin },
    { label: isWin ? 'DAMAGE DEALT' : 'DAMAGE TAKEN', value: `${isWin ? playerDmg : captainDmg} HP`, danger: !isWin },
  ]);

  ctx.fillStyle = PALETTE.inkMuted;
  ctx.font = '700 16px Georgia, "Times New Roman", serif';
  ctx.textAlign = 'center';
  ctx.fillText(
    `Final HP: You ${Math.max(0, state.playerHp)} / ${state.playerMaxHp}  ·  ${state.captain.name}: ${Math.max(0, state.captainHp)} / ${state.captainMaxHp}`,
    CANVAS_WIDTH * 0.5,
    y + 318,
  );

  const primaryBtn = {
    x: x + 134,
    y: y + 372,
    w: 264,
    h: 68,
    action: isWin ? 'next_duel' : 'retry',
  };
  const titleBtn = {
    x: x + 442,
    y: y + 372,
    w: 264,
    h: 68,
    action: 'to_title',
  };

  for (const btn of [primaryBtn, titleBtn]) {
    const hov = hoveredAction === btn.action;
    roundRectPath(ctx, btn.x, btn.y, btn.w, btn.h, 12);
    ctx.fillStyle = hov ? PALETTE.seafoam : btn.action === 'retry' ? PALETTE.coral : PALETTE.deepTeal;
    ctx.fill();
    ctx.strokeStyle = PALETTE.borderInk;
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = PALETTE.creamSoft;
    ctx.font = '800 20px Georgia, "Times New Roman", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const label =
      btn.action === 'next_duel'
        ? state.captain.index < CAPTAINS.length - 1
          ? 'NEXT CAPTAIN'
          : 'PLAY AGAIN'
        : btn.action === 'retry'
          ? 'REMATCH'
          : 'LADDER / TITLE';
    ctx.fillText(label, btn.x + btn.w * 0.5, btn.y + btn.h * 0.52);
  }

  ctx.restore();
  return { buttons: [primaryBtn, titleBtn] };
}
