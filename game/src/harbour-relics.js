import { GAME_RULES } from './config.js';

/**
 * Twelve Harbour Relics drafted 1-of-3 after each victory. All passives stack.
 */
export const RELICS = Object.freeze([
  Object.freeze({
    id: 'max_hp_4',
    name: 'Oak Hull',
    shortText: '+4 Max HP',
    desc: 'Gain +4 maximum HP for this and future duels.',
    icon: 'hull',
    color: '#1e3a5f',
  }),
  Object.freeze({
    id: 'first_drown_free',
    name: 'Corked Locker',
    shortText: '1st drown/hand free',
    desc: 'Your first drowned card each hand deals 0 HP damage.',
    icon: 'locker',
    color: '#2d6a73',
  }),
  Object.freeze({
    id: 'trump_dmg_1',
    name: 'Gilded Gaff',
    shortText: 'Trump dmg +1',
    desc: 'Your trick wins with the Trump suit deal +1 damage.',
    icon: 'gaff',
    color: '#176a73',
  }),
  Object.freeze({
    id: 'buoy_play_heal_1',
    name: 'Cork Float',
    shortText: 'Buoy played heals 1',
    desc: 'Whenever you play a value 1 Buoy, heal 1 HP.',
    icon: 'buoy',
    color: '#4c9394',
  }),
  Object.freeze({
    id: 'shell_heal_1',
    name: 'Pearl Clasp',
    shortText: 'Shell heal +1',
    desc: 'Winning a trick with Shells heals +1 extra HP.',
    icon: 'pearl',
    color: '#c94c7a',
  }),
  Object.freeze({
    id: 'start_tide_1',
    name: 'Ebb Chart',
    shortText: 'Start Tide -1 (1)',
    desc: 'Each hand starts with Tide 1 lower (Tide 1 normally, min 1).',
    icon: 'chart',
    color: '#1e3a5f',
  }),
  Object.freeze({
    id: 'captain_drown_plus_1',
    name: 'Barnacle Hook',
    shortText: 'Captain drown +1/card',
    desc: 'Each card drowned from the captain hand deals +1 extra HP.',
    icon: 'hook',
    color: '#41585c',
  }),
  Object.freeze({
    id: 'lantern_dmg_1',
    name: 'Brass Wick',
    shortText: 'Lantern dmg +1',
    desc: 'Winning a trick with Lanterns deals +1 extra damage.',
    icon: 'wick',
    color: '#d47a1c',
  }),
  Object.freeze({
    id: 'hand_size_9',
    name: 'Extra Satchel',
    shortText: 'Hand size +1 (9)',
    desc: 'Draw +1 card at the start of every hand (9 cards).',
    icon: 'satchel',
    color: '#2d6a73',
  }),
  Object.freeze({
    id: 'anchor_win_heal_1',
    name: 'Harbour Chain',
    shortText: 'Anchor win heals 1',
    desc: 'Winning a trick with Anchors heals 1 HP.',
    icon: 'chain',
    color: '#1e3a5f',
  }),
  Object.freeze({
    id: 'storm_no_extra_tide',
    name: 'Lightning Rod',
    shortText: 'Your Storm: no +1 tide',
    desc: 'When you win with Storms, Tide does not rise the extra +1.',
    icon: 'rod',
    color: '#6b3fa0',
  }),
  Object.freeze({
    id: 'revive_once_6hp',
    name: 'Second Wind',
    shortText: 'Revive once (6 HP)',
    desc: 'Once per duel, if you drop to 0 HP or less, revive at 6 HP.',
    icon: 'wind',
    color: '#4c9394',
  }),
]);

const RELIC_BY_ID = new Map(RELICS.map((r) => [r.id, r]));

export function getRelicById(id) {
  return RELIC_BY_ID.get(id) ?? null;
}

/**
 * Compute stacked passive modifiers from a list of owned relic IDs.
 */
export function summarizeRelics(relicIds = []) {
  const counts = {};
  for (const id of relicIds) {
    if (!RELIC_BY_ID.has(id)) continue;
    counts[id] = (counts[id] ?? 0) + 1;
  }

  return {
    counts,
    maxHpBonus: (counts.max_hp_4 ?? 0) * 4,
    freeDrownsPerHand: counts.first_drown_free ?? 0,
    trumpDamageBonus: counts.trump_dmg_1 ?? 0,
    buoyPlayHeal: counts.buoy_play_heal_1 ?? 0,
    shellHealBonus: counts.shell_heal_1 ?? 0,
    startTideReduction: counts.start_tide_1 ?? 0,
    captainDrownBonus: counts.captain_drown_plus_1 ?? 0,
    lanternDamageBonus: counts.lantern_dmg_1 ?? 0,
    handSizeBonus: counts.hand_size_9 ?? 0,
    anchorWinHeal: counts.anchor_win_heal_1 ?? 0,
    negateOwnStormExtraTide: (counts.storm_no_extra_tide ?? 0) > 0,
    reviveCharges: counts.revive_once_6hp ?? 0,
  };
}

/**
 * Roll 3 distinct relic options for a post-win draft, preferring unowned relics first.
 */
export function rollRelicChoices(ownedRelicIds = [], rng, count = GAME_RULES.relicChoicesCount) {
  const ownedSet = new Set(ownedRelicIds);
  const unowned = RELICS.filter((r) => !ownedSet.has(r.id));
  const pool = unowned.length >= count ? unowned : RELICS.slice();
  return rng.shuffle(pool).slice(0, Math.min(count, pool.length));
}
