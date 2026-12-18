import { createRng, normalizeSeed } from './cards-deck.js';
import { getCaptainByIndex } from './captains-ladder.js';
import { GAME_RULES, SHOT_MODES, SUIT_META } from './config.js';
import { rollRelicChoices, summarizeRelics } from './harbour-relics.js';
import { createDuelState } from './trick-rules.js';

function makeCard(suit, value) {
  return {
    id: `${suit}-${value}`,
    suit,
    value,
    isBuoy: value === GAME_RULES.buoyValue,
    powerWord: SUIT_META[suit].powerWord,
  };
}

/**
 * Parse ?shot=cover|title|win|loss&seed=7 from a URL query string.
 */
export function parseShotQuery(search = '') {
  const params = new URLSearchParams(search);
  const rawShot = (params.get('shot') || '').trim().toLowerCase();
  const shot = SHOT_MODES.includes(rawShot) ? rawShot : null;
  const rawSeed = params.get('seed');
  const seed = rawSeed !== null && rawSeed !== '' ? normalizeSeed(Number.isFinite(Number(rawSeed)) ? Number(rawSeed) : rawSeed) : GAME_RULES.defaultSeed;
  return { shot, seed };
}

/**
 * Build a deterministic, frozen scene descriptor for ?shot=cover|title|win|loss.
 */
export function buildShotScene(shot, seed = GAME_RULES.defaultSeed) {
  const normSeed = normalizeSeed(seed);
  const rng = createRng(normSeed);
  const ownedRelics = ['max_hp_4', 'first_drown_free', 'lantern_dmg_1'];

  if (shot === 'title') {
    const ladder = {
      unlockedIndex: 3,
      selectedIndex: 3,
      defeatedIndices: [0, 1, 2],
      relicIds: ownedRelics,
    };
    return {
      shot: 'title',
      seed: normSeed,
      screen: 'title',
      timeSec: 1.25,
      ladder,
      duel: null,
      ui: {},
      relicChoices: [],
      hoveredAction: 'play',
    };
  }

  if (shot === 'cover') {
    const captain = getCaptainByIndex(3); // #4/8 Old Marrow (Buoys drown)
    const relicIds = ['first_drown_free', 'shell_heal_1'];
    const base = createDuelState({
      captain,
      relicIds,
      seed: normSeed,
      startingLeader: 'captain',
    });

    const oppCard = makeCard('storms', 11);
    const playerCard = makeCard('lanterns', 9);
    const captainHand = [
      makeCard('anchors', 3),
      makeCard('shells', 7),
      makeCard('anchors', 8),
      makeCard('storms', 9),
      makeCard('lanterns', 10),
      makeCard('storms', 12),
    ];
    const playerHand = [
      makeCard('shells', 1),
      makeCard('anchors', 4),
      makeCard('lanterns', 6),
      makeCard('shells', 8),
      makeCard('storms', 10),
      makeCard('anchors', 12),
    ];

    const duel = {
      ...base,
      round: 2,
      trickNumber: 6, // 6 % 4 = 2 (Lanterns now), 7 % 4 = 3 (Storms next)
      tide: 6,
      playerHp: 19,
      playerMaxHp: 24,
      captainHp: 12,
      captainMaxHp: captain.maxHp,
      playerHand,
      captainHand,
      playerTricks: 3,
      captainTricks: 2,
      playerDrownedTotal: 1,
      captainDrownedTotal: 2,
      playerDamageDealt: 14,
      captainDamageDealt: 9,
      leader: 'captain',
      leadCard: null,
      status: 'playing',
    };

    const ui = {
      phase: 'trick_pause',
      hoveredCardId: 'storms-10',
      allowFrozenHover: true,
      hoveredButton: null,
      muted: false,
      displayCaptainCard: oppCard,
      displayPlayerCard: playerCard,
      displayLeader: 'captain',
      displayWinner: 'player',
      displayTrump: 'lanterns',
      displayTide: 6,
      trumpBanner: 'TRUMP CUT!',
      coverTitleBadge: 'TIDEBOUND',
      statusLine: 'YOU WIN THE TRICK - TIDE RISES: LOW CARDS DROWN -1 HP',
      roundBanner: null,
      splashes: [
        {
          x: 812,
          y: 52,
          text: '-4 HP',
          kind: 'damage',
          progress: 0.24,
          seedOffset: 0.35,
        },
      ],
      drownGhosts: [],
    };

    return {
      shot: 'cover',
      seed: normSeed,
      screen: 'duel',
      timeSec: 1.25,
      ladder: {
        unlockedIndex: 3,
        selectedIndex: 3,
        defeatedIndices: [0, 1, 2],
        relicIds,
      },
      duel,
      ui,
      relicChoices: [],
      hoveredAction: null,
    };
  }

  if (shot === 'win') {
    const captain = getCaptainByIndex(3); // Old Marrow defeated
    const base = createDuelState({ captain, relicIds: ownedRelics, seed: normSeed });
    const duel = {
      ...base,
      round: 2,
      trickNumber: 8,
      tide: 7,
      playerHp: 18,
      playerMaxHp: 28,
      captainHp: 0,
      captainMaxHp: captain.maxHp,
      playerTricks: 5,
      captainTricks: 3,
      playerDrownedTotal: 1,
      captainDrownedTotal: 3,
      playerDamageDealt: 28,
      captainDamageDealt: 10,
      status: 'win',
    };
    const relicChoices = rollRelicChoices(ownedRelics, rng);
    return {
      shot: 'win',
      seed: normSeed,
      screen: 'win',
      timeSec: 1.25,
      ladder: {
        unlockedIndex: 4,
        selectedIndex: 4,
        defeatedIndices: [0, 1, 2, 3],
        relicIds: ownedRelics,
      },
      duel,
      ui: {
        phase: 'trick_pause',
        displayTide: 7,
        statusLine: 'Old Marrow sunk — Draft 1 of 3 Harbour Relics!',
      },
      relicChoices,
      hoveredAction: 'pick_relic:0',
    };
  }

  // shot === 'loss'
  const captain = getCaptainByIndex(4); // #5 Captain Rook (Player drown -2 HP)
  const lossRelics = ['max_hp_4', 'first_drown_free', 'lantern_dmg_1', 'shell_heal_1'];
  const base = createDuelState({
    captain,
    relicIds: lossRelics,
    seed: normSeed,
  });
  const duel = {
    ...base,
    round: 2,
    trickNumber: 8,
    tide: 8,
    playerHp: 0,
    playerMaxHp: GAME_RULES.basePlayerHp + summarizeRelics(lossRelics).maxHpBonus,
    captainHp: 11,
    captainMaxHp: captain.maxHp,
    playerTricks: 3,
    captainTricks: 5,
    playerDrownedTotal: 4,
    captainDrownedTotal: 1,
    playerDamageDealt: 16,
    captainDamageDealt: 28,
    status: 'loss',
  };

  return {
    shot: 'loss',
    seed: normSeed,
    screen: 'loss',
    timeSec: 1.25,
    ladder: {
      unlockedIndex: 4,
      selectedIndex: 4,
      defeatedIndices: [0, 1, 2, 3],
      relicIds: lossRelics,
    },
    duel,
    ui: {
      phase: 'trick_pause',
      displayTide: 8,
      statusLine: 'Your vessel was swallowed by Captain Rook’s flood.',
    },
    relicChoices: [],
    hoveredAction: 'retry',
  };
}
