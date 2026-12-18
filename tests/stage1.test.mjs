import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { CANVAS_HEIGHT, CANVAS_WIDTH, PALETTE, SUIT_ORDER } from '../game/src/config.js';
import { createDeck, createRng, dealHandsFromShoe, shuffleDeck } from '../game/src/cards-deck.js';
import { CAPTAINS, createLadderState, getCaptainById, isCaptainUnlocked, recordCaptainVictory } from '../game/src/captains-ladder.js';
import { RELICS, rollRelicChoices, summarizeRelics } from '../game/src/harbour-relics.js';
import { applyTideRiseAndFlood, computeTideDelta, doesCardDrown, getStartingTide } from '../game/src/tide-flood.js';
import {
  computeTrickOutcome,
  createDuelState,
  getCurrentTrump,
  getLegalCards,
  getNextTrump,
  resolveFullTrick,
  resolveTrickWinner,
} from '../game/src/trick-rules.js';
import { chooseCaptainCard, isRivalLowHeavy } from '../game/src/captain-ai.js';
import { readGameTree } from '../vendor/makefun-game.ts';

function card(suit, value) {
  return { id: `${suit}-${value}`, suit, value, isBuoy: value === 1, powerWord: suit.toUpperCase() };
}

test('hard constraints: static game/, zero http/eval/new Function, 1280x800, palette', () => {
  assert.equal(CANVAS_WIDTH, 1280);
  assert.equal(CANVAS_HEIGHT, 800);
  assert.equal(PALETTE.creamPaper, '#f6ecd7');
  assert.equal(PALETTE.deepTeal, '#0d4f57');

  const tree = readGameTree(join(process.cwd(), 'game'));
  assert.ok(tree.files.some((f) => f.path === 'index.html'));
  for (const file of tree.files) {
    const content = readFileSync(join(process.cwd(), 'game', file.path), 'utf8');
    assert.equal(/https?:\/\//i.test(content), false, `Found http URL in game/${file.path}`);
    assert.equal(/\beval\s*\(/.test(content), false, `Found eval in game/${file.path}`);
    assert.equal(/\bnew\s+Function\b/.test(content), false, `Found new Function in game/${file.path}`);
  }
});

test('cards-deck: 48 unique cards, deterministic RNG, and shoe reshuffle', () => {
  const deck = createDeck();
  assert.equal(deck.length, 48);
  assert.equal(new Set(deck.map((c) => c.id)).size, 48);
  assert.equal(deck.filter((c) => c.isBuoy).length, 4);

  const s1 = shuffleDeck(deck, createRng(7)).map((c) => c.id);
  const s2 = shuffleDeck(deck, createRng(7)).map((c) => c.id);
  assert.deepEqual(s1, s2);

  let shoe = shuffleDeck(deck, createRng(7));
  const rng = createRng(7);
  const d1 = dealHandsFromShoe(shoe, rng, 9, 9);
  assert.equal(d1.playerHand.length, 9);
  assert.equal(d1.captainHand.length, 9);
  assert.equal(d1.shoe.length, 30);

  const d2 = dealHandsFromShoe(d1.shoe, rng, 9, 9);
  assert.equal(d2.shoe.length, 12);
  assert.equal(d2.reshuffled, false);

  const d3 = dealHandsFromShoe(d2.shoe, rng, 9, 9);
  assert.equal(d3.reshuffled, true);
  assert.equal(d3.playerHand.length, 9);
  assert.equal(d3.captainHand.length, 9);
  assert.equal(d3.shoe.length, 30);
});

test('captains-ladder: 8 captains, exact stats, monotonic AI skill, sequential unlock', () => {
  assert.equal(CAPTAINS.length, 8);
  assert.deepEqual(
    CAPTAINS.map((c) => [c.name, c.maxHp]),
    [
      ['Pippa Gull', 20],
      ['Bram Kelp', 22],
      ['Sella Vane', 24],
      ['Old Marrow', 26],
      ['Captain Rook', 27],
      ['Ines Gale', 29],
      ['Mother Silt', 31],
      ['Admiral Drowne', 34],
    ],
  );
  for (let i = 1; i < CAPTAINS.length; i++) {
    assert.ok(CAPTAINS[i].aiErrorRate < CAPTAINS[i - 1].aiErrorRate);
  }

  let ladder = createLadderState();
  assert.equal(isCaptainUnlocked(ladder, 0), true);
  assert.equal(isCaptainUnlocked(ladder, 1), false);
  ladder = recordCaptainVictory(ladder, 0);
  assert.equal(isCaptainUnlocked(ladder, 1), true);
  assert.equal(isCaptainUnlocked(ladder, 2), false);
});

test('harbour-relics: 12 relics, stackable passives, 1-of-3 draft', () => {
  assert.equal(RELICS.length, 12);
  const summary = summarizeRelics(['max_hp_4', 'max_hp_4', 'first_drown_free', 'revive_once_6hp']);
  assert.equal(summary.maxHpBonus, 8);
  assert.equal(summary.freeDrownsPerHand, 1);
  assert.equal(summary.reviveCharges, 1);

  const choices = rollRelicChoices(['max_hp_4', 'shell_heal_1'], createRng(7));
  assert.equal(choices.length, 3);
  assert.equal(new Set(choices.map((r) => r.id)).size, 3);
  assert.equal(choices.some((r) => r.id === 'max_hp_4'), false);
});

test('trick-rules: follow suit, trump rotation, damage, and suit powers', () => {
  assert.deepEqual(SUIT_ORDER, ['shells', 'anchors', 'lanterns', 'storms']);
  const pippa = getCaptainById('pippa_gull');
  const bram = getCaptainById('bram_kelp');

  assert.equal(getCurrentTrump(0, pippa), 'shells');
  assert.equal(getNextTrump(0, pippa), 'anchors');
  assert.equal(getCurrentTrump(1, pippa), 'anchors');
  assert.equal(getCurrentTrump(0, bram), 'storms');
  assert.equal(getNextTrump(0, bram), 'storms');

  const hand = [card('shells', 4), card('anchors', 9), card('storms', 12)];
  assert.equal(getLegalCards(hand, card('shells', 7)).length, 1);
  assert.equal(getLegalCards(hand, card('lanterns', 7)).length, 3);

  // Higher same suit wins; trump beats non-trump; off-suit non-trump loses
  assert.equal(resolveTrickWinner(card('anchors', 6), card('anchors', 10), 'player', 'shells'), 'captain');
  assert.equal(resolveTrickWinner(card('anchors', 12), card('shells', 2), 'player', 'shells'), 'captain');
  assert.equal(resolveTrickWinner(card('anchors', 3), card('lanterns', 12), 'player', 'shells'), 'player');

  // Same suit margin min 1
  const sameSuit = computeTrickOutcome({
    leadCard: card('anchors', 4),
    followCard: card('anchors', 9),
    leader: 'player',
    trumpSuit: 'shells',
    captain: pippa,
    relicSummary: summarizeRelics([]),
  });
  assert.equal(sameSuit.winner, 'captain');
  assert.equal(sameSuit.damage, 5);

  // Trump flat 4 + Lanterns +2 + Mother Silt +1
  const motherSilt = getCaptainById('mother_silt');
  const trumpCut = computeTrickOutcome({
    leadCard: card('shells', 11),
    followCard: card('lanterns', 2),
    leader: 'player',
    trumpSuit: 'lanterns',
    captain: motherSilt,
    relicSummary: summarizeRelics([]),
  });
  assert.equal(trumpCut.winner, 'captain');
  assert.equal(trumpCut.damage, 4 + 2 + 1);

  // Mother Silt doubles Shells heal
  const siltHeal = computeTrickOutcome({
    leadCard: card('shells', 3),
    followCard: card('shells', 8),
    leader: 'player',
    trumpSuit: 'anchors',
    captain: motherSilt,
    relicSummary: summarizeRelics([]),
  });
  assert.equal(siltHeal.winnerHeal, 4);
});

test('tide-flood: drown threshold, Buoy immunity vs Old Marrow, Rook -2, Anchors/Storms, relics', () => {
  const pippa = getCaptainById('pippa_gull');
  const oldMarrow = getCaptainById('old_marrow');
  const rook = getCaptainById('captain_rook');
  const drowne = getCaptainById('admiral_drowne');
  const sella = getCaptainById('sella_vane');

  assert.equal(getStartingTide(sella, summarizeRelics([])), 4);
  assert.equal(getStartingTide(sella, summarizeRelics(['start_tide_1'])), 3);
  assert.equal(getStartingTide(pippa, summarizeRelics(['start_tide_1'])), 1);

  assert.equal(doesCardDrown(card('shells', 1), 5, pippa), false);
  assert.equal(doesCardDrown(card('shells', 1), 2, oldMarrow), true);

  // Anchors tide does NOT rise even for Admiral Drowne
  assert.equal(
    computeTideDelta({
      winner: 'captain',
      winnerCard: card('anchors', 9),
      captain: drowne,
      relicSummary: summarizeRelics([]),
    }),
    0,
  );
  // Admiral Drowne Storms win: +2 base + 1 storm = +3
  assert.equal(
    computeTideDelta({
      winner: 'captain',
      winnerCard: card('storms', 9),
      captain: drowne,
      relicSummary: summarizeRelics([]),
    }),
    3,
  );
  // Player Lightning Rod negates own Storm extra tide
  assert.equal(
    computeTideDelta({
      winner: 'player',
      winnerCard: card('storms', 9),
      captain: pippa,
      relicSummary: summarizeRelics(['storm_no_extra_tide']),
    }),
    1,
  );

  // Rook -2 drown dmg + first_drown_free relic absorbs 1 card
  const flood = applyTideRiseAndFlood({
    tide: 3,
    winner: 'captain',
    winnerCard: card('lanterns', 9),
    playerHand: [card('shells', 1), card('anchors', 2), card('lanterns', 3), card('storms', 8)],
    captainHand: [card('shells', 3)],
    captain: rook,
    relicSummary: summarizeRelics(['first_drown_free', 'captain_drown_plus_1']),
    freeDrownsRemaining: 1,
  });
  assert.equal(flood.tide, 4);
  assert.equal(flood.playerDrowned.length, 2); // 2 and 3 drown; Buoy 1 stays safe
  assert.equal(flood.playerDrownDamage, 2); // first card free, second deals 2
  assert.equal(flood.captainDrowned.length, 1);
  assert.equal(flood.captainDrownDamage, 2); // 1 base + 1 Barnacle Hook
});

test('duel state machine: revive once 6HP, round refill, and deterministic AI duel', () => {
  const pippa = getCaptainById('pippa_gull');
  let state = createDuelState({
    captain: pippa,
    relicIds: ['revive_once_6hp', 'buoy_play_heal_1'],
    seed: 7,
    startingLeader: 'player',
  });
  state = {
    ...state,
    playerHp: 2,
    playerHand: [card('shells', 1), card('anchors', 8)],
    captainHand: [card('shells', 10), card('anchors', 4)],
  };
  const next = resolveFullTrick(state, 'shells-1', 'shells-10');
  // Buoy heals 2->3, then loses 10-1=9 damage -> -6 <= 0 -> revives at 6 HP!
  assert.equal(next.playerHp, 6);
  assert.equal(next.reviveChargesRemaining, 0);
  assert.equal(next.lastReport.revived, true);
  assert.equal(next.status, 'playing');

  // Empty hand triggers new round & tide reset
  let roundEndState = createDuelState({ captain: getCaptainById('sella_vane'), seed: 7 });
  roundEndState = {
    ...roundEndState,
    tide: 9,
    playerHand: [card('anchors', 10)],
    captainHand: [card('anchors', 8), card('storms', 11)],
  };
  const afterLast = resolveFullTrick(roundEndState, 'anchors-10', 'anchors-8');
  assert.equal(afterLast.round, 2);
  assert.equal(afterLast.tide, 4); // Sella Vane resets to 4
  assert.equal(afterLast.playerHand.length, 8);
  assert.equal(afterLast.captainHand.length, 8);

  // AI heuristics: rival low heavy & deterministic full simulation
  assert.equal(isRivalLowHeavy([card('shells', 1), card('anchors', 2), card('storms', 3), card('lanterns', 10)], 2), true);

  function runFullSim(seed) {
    let duel = createDuelState({ captain: getCaptainById('ines_gale'), relicIds: ['hand_size_9'], seed });
    const simRng = createRng(seed + 99);
    let safety = 0;
    while (duel.status === 'playing' && safety < 200) {
      safety += 1;
      if (duel.leader === 'player') {
        const pLegal = getLegalCards(duel.playerHand, null);
        const pCard = pLegal[0];
        const cCard = chooseCaptainCard({ ...duel, leadCard: pCard }, simRng);
        duel = resolveFullTrick(duel, pCard.id, cCard.id, simRng);
      } else {
        const cCard = chooseCaptainCard({ ...duel, leadCard: null }, simRng);
        const pLegal = getLegalCards(duel.playerHand, cCard);
        const pCard = pLegal[0];
        duel = resolveFullTrick(duel, cCard.id, pCard.id, simRng);
      }
    }
    return { status: duel.status, tricks: duel.trickNumber, pHp: duel.playerHp, cHp: duel.captainHp };
  }

  const runA = runFullSim(7);
  const runB = runFullSim(7);
  assert.notEqual(runA.status, 'playing');
  assert.deepEqual(runA, runB);
});

test('main.ts copies game/ and screenshots/ byte-identically twice', () => {
  const outA = mkdtempSync(join(tmpdir(), 'tidebound-a-'));
  const outB = mkdtempSync(join(tmpdir(), 'tidebound-b-'));
  try {
    execFileSync(process.execPath, ['main.ts'], {
      cwd: process.cwd(),
      env: { ...process.env, MAKEFUN_OUTPUT_DIR: outA },
      stdio: 'pipe',
    });
    execFileSync(process.execPath, ['main.ts'], {
      cwd: process.cwd(),
      env: { ...process.env, MAKEFUN_OUTPUT_DIR: outB },
      stdio: 'pipe',
    });

    const filesA = readdirSync(join(outA, 'game', 'src')).sort();
    const filesB = readdirSync(join(outB, 'game', 'src')).sort();
    assert.deepEqual(filesA, filesB);
    for (const name of filesA) {
      assert.deepEqual(
        readFileSync(join(outA, 'game', 'src', name)),
        readFileSync(join(outB, 'game', 'src', name)),
      );
    }
    assert.deepEqual(
      readFileSync(join(outA, 'game', 'index.html')),
      readFileSync(join(outB, 'game', 'index.html')),
    );
  } finally {
    rmSync(outA, { recursive: true, force: true });
    rmSync(outB, { recursive: true, force: true });
  }
});
