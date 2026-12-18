import { GAME_RULES } from './config.js';

/**
 * Eight Harbour Captains forming TIDEBOUND's sequential duel ladder.
 * Portrait colors intentionally avoid coral (damage/danger) and gold (trump).
 */
export const CAPTAINS = Object.freeze([
  Object.freeze({
    id: 'pippa_gull',
    index: 0,
    rank: 1,
    name: 'Pippa Gull',
    epithet: 'Harbour Skiff',
    maxHp: 20,
    ruleId: 'none',
    ruleShort: 'No special rule',
    ruleDesc: 'Standard harbour rules. Learn the rising tide.',
    handSize: GAME_RULES.baseHandSize,
    startTide: GAME_RULES.baseTideStart,
    buoysDrown: false,
    playerDrownDamage: 1,
    captainDamageBonus: 0,
    shellHealMultiplier: 1,
    tideOnCaptainWin: 1,
    fixedTrump: null,
    aiErrorRate: 0.32,
    portrait: Object.freeze({
      coat: '#2d6a73',
      trim: '#d9e3ef',
      skin: '#e8cbb0',
      hat: 'beanie',
      hatColor: '#c94c7a',
      feature: 'gull_feather',
      eyeStyle: 'bright',
    }),
  }),
  Object.freeze({
    id: 'bram_kelp',
    index: 1,
    rank: 2,
    name: 'Bram Kelp',
    epithet: 'Storm-Watch',
    maxHp: 22,
    ruleId: 'trump_always_storms',
    ruleShort: 'Trump always Storms',
    ruleDesc: 'Trump never rotates; Storms is always trump.',
    handSize: GAME_RULES.baseHandSize,
    startTide: GAME_RULES.baseTideStart,
    buoysDrown: false,
    playerDrownDamage: 1,
    captainDamageBonus: 0,
    shellHealMultiplier: 1,
    tideOnCaptainWin: 1,
    fixedTrump: 'storms',
    aiErrorRate: 0.24,
    portrait: Object.freeze({
      coat: '#2a584c',
      trim: '#9bc4b5',
      skin: '#dec0a4',
      hat: 'souwester',
      hatColor: '#6b3fa0',
      feature: 'kelp_beard',
      eyeStyle: 'squint',
    }),
  }),
  Object.freeze({
    id: 'sella_vane',
    index: 2,
    rank: 3,
    name: 'Sella Vane',
    epithet: 'Floodgate Keeper',
    maxHp: 24,
    ruleId: 'tide_starts_4',
    ruleShort: 'Tide starts 4',
    ruleDesc: 'Each hand opens with Tide already at 4.',
    handSize: GAME_RULES.baseHandSize,
    startTide: 4,
    buoysDrown: false,
    playerDrownDamage: 1,
    captainDamageBonus: 0,
    shellHealMultiplier: 1,
    tideOnCaptainWin: 1,
    fixedTrump: null,
    aiErrorRate: 0.18,
    portrait: Object.freeze({
      coat: '#1e3a5f',
      trim: '#8eb2d4',
      skin: '#d9b598',
      hat: 'bicorne',
      hatColor: '#12262a',
      feature: 'brass_spyglass',
      eyeStyle: 'sharp',
    }),
  }),
  Object.freeze({
    id: 'old_marrow',
    index: 3,
    rank: 4,
    name: 'Old Marrow',
    epithet: 'Wreck-Scavenger',
    maxHp: 26,
    ruleId: 'buoys_drown',
    ruleShort: 'Buoys drown',
    ruleDesc: 'Value 1 Buoys lose immunity and drown when below Tide.',
    handSize: GAME_RULES.baseHandSize,
    startTide: GAME_RULES.baseTideStart,
    buoysDrown: true,
    playerDrownDamage: 1,
    captainDamageBonus: 0,
    shellHealMultiplier: 1,
    tideOnCaptainWin: 1,
    fixedTrump: null,
    aiErrorRate: 0.14,
    portrait: Object.freeze({
      coat: '#3d3a4b',
      trim: '#b8b3c8',
      skin: '#cfc6b8',
      hat: 'hood',
      hatColor: '#252331',
      feature: 'bone_collar',
      eyeStyle: 'hollow',
    }),
  }),
  Object.freeze({
    id: 'captain_rook',
    index: 4,
    rank: 5,
    name: 'Captain Rook',
    epithet: 'Iron Bell',
    maxHp: 27,
    ruleId: 'player_drown_2',
    ruleShort: 'Player drown -2 HP',
    ruleDesc: 'Each card drowned from your hand deals 2 HP instead of 1.',
    handSize: GAME_RULES.baseHandSize,
    startTide: GAME_RULES.baseTideStart,
    buoysDrown: false,
    playerDrownDamage: 2,
    captainDamageBonus: 0,
    shellHealMultiplier: 1,
    tideOnCaptainWin: 1,
    fixedTrump: null,
    aiErrorRate: 0.1,
    portrait: Object.freeze({
      coat: '#203b40',
      trim: '#7ca3ab',
      skin: '#c79e82',
      hat: 'helm',
      hatColor: '#41585c',
      feature: 'eyepatch',
      eyeStyle: 'stern',
    }),
  }),
  Object.freeze({
    id: 'ines_gale',
    index: 5,
    rank: 6,
    name: 'Ines Gale',
    epithet: 'Squall Rig',
    maxHp: 29,
    ruleId: 'captain_hand_9',
    ruleShort: 'Captain hand 9',
    ruleDesc: 'Ines Gale draws 9 cards per hand instead of 8.',
    handSize: 9,
    startTide: GAME_RULES.baseTideStart,
    buoysDrown: false,
    playerDrownDamage: 1,
    captainDamageBonus: 0,
    shellHealMultiplier: 1,
    tideOnCaptainWin: 1,
    fixedTrump: null,
    aiErrorRate: 0.07,
    portrait: Object.freeze({
      coat: '#5c3378',
      trim: '#d6c3ea',
      skin: '#e2bfa3',
      hat: 'tricorne',
      hatColor: '#1e3a5f',
      feature: 'wind_scarf',
      eyeStyle: 'sharp',
    }),
  }),
  Object.freeze({
    id: 'mother_silt',
    index: 6,
    rank: 7,
    name: 'Mother Silt',
    epithet: 'Reef Matron',
    maxHp: 31,
    ruleId: 'dmg_plus_1_shell_double',
    ruleShort: 'Dmg +1 | Shells x2',
    ruleDesc: 'Captain deals +1 trick damage and heals double (4 HP) on Shells.',
    handSize: GAME_RULES.baseHandSize,
    startTide: GAME_RULES.baseTideStart,
    buoysDrown: false,
    playerDrownDamage: 1,
    captainDamageBonus: 1,
    shellHealMultiplier: 2,
    tideOnCaptainWin: 1,
    fixedTrump: null,
    aiErrorRate: 0.03,
    portrait: Object.freeze({
      coat: '#264d47',
      trim: '#c94c7a',
      skin: '#b7c0b4',
      hat: 'crown_shells',
      hatColor: '#c94c7a',
      feature: 'barnacles',
      eyeStyle: 'calm',
    }),
  }),
  Object.freeze({
    id: 'admiral_drowne',
    index: 7,
    rank: 8,
    name: 'Admiral Drowne',
    epithet: 'Deep Sovereign',
    maxHp: 34,
    ruleId: 'tide_plus_2_on_win',
    ruleShort: 'Tide +2 / win',
    ruleDesc: 'Whenever Admiral Drowne wins a trick (non-Anchor), Tide rises +2.',
    handSize: GAME_RULES.baseHandSize,
    startTide: GAME_RULES.baseTideStart,
    buoysDrown: false,
    playerDrownDamage: 1,
    captainDamageBonus: 0,
    shellHealMultiplier: 1,
    tideOnCaptainWin: 2,
    fixedTrump: null,
    aiErrorRate: 0,
    portrait: Object.freeze({
      coat: '#072e33',
      trim: '#87b8be',
      skin: '#9fb8ba',
      hat: 'admiral_bicorne',
      hatColor: '#1e3a5f',
      feature: 'abyss_beard',
      eyeStyle: 'glow_teal',
    }),
  }),
]);

export function getCaptainByIndex(index) {
  return CAPTAINS[index] ?? CAPTAINS[0];
}

export function getCaptainById(id) {
  return CAPTAINS.find((c) => c.id === id) ?? CAPTAINS[0];
}

/**
 * Create initial in-memory ladder progression state.
 */
export function createLadderState() {
  return {
    unlockedIndex: 0,
    selectedIndex: 0,
    defeatedIndices: [],
    relicIds: [],
  };
}

export function isCaptainUnlocked(ladder, index) {
  return index >= 0 && index < CAPTAINS.length && index <= ladder.unlockedIndex;
}

/**
 * Record victory over a captain, unlocking the next rung sequentially.
 */
export function recordCaptainVictory(ladder, captainIndex) {
  const defeated = ladder.defeatedIndices.includes(captainIndex)
    ? ladder.defeatedIndices.slice()
    : [...ladder.defeatedIndices, captainIndex];
  const nextUnlock = Math.min(CAPTAINS.length - 1, Math.max(ladder.unlockedIndex, captainIndex + 1));
  return {
    ...ladder,
    defeatedIndices: defeated,
    unlockedIndex: nextUnlock,
    selectedIndex: nextUnlock,
  };
}

export function addRelicToLadder(ladder, relicId) {
  return {
    ...ladder,
    relicIds: [...ladder.relicIds, relicId],
  };
}
