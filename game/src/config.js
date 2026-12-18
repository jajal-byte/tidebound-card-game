/**
 * TIDEBOUND core configuration, palette, suits, and rule constants.
 * Coral is reserved strictly for damage and tide danger; gold is reserved strictly for trump.
 */

export const CANVAS_WIDTH = 1280;
export const CANVAS_HEIGHT = 800;

export const PALETTE = Object.freeze({
  creamPaper: '#f6ecd7',
  creamDeep: '#eadcc0',
  creamSoft: '#fbf5e8',
  deepTeal: '#0d4f57',
  abyssalTeal: '#072e33',
  midTeal: '#176a73',
  seafoam: '#4c9394',
  inkDark: '#12262a',
  inkMuted: '#41585c',
  borderInk: '#203b40',
  /** Strictly reserved for HP damage and tide danger warnings. */
  coral: '#e04f44',
  coralSoft: '#f6c8c3',
  /** Strictly reserved for current/next trump indicators and trump borders. */
  gold: '#d89f24',
  goldSoft: '#f8e6b4',
});

/** Canonical trump rotation order: Shells > Anchors > Lanterns > Storms. */
export const SUIT_ORDER = Object.freeze(['shells', 'anchors', 'lanterns', 'storms']);

export const SUIT_META = Object.freeze({
  shells: Object.freeze({
    id: 'shells',
    name: 'Shells',
    shape: 'shell',
    color: '#c94c7a',
    tint: '#f8dce7',
    powerWord: 'HEAL',
    powerDesc: 'Win: heal 2 HP',
  }),
  anchors: Object.freeze({
    id: 'anchors',
    name: 'Anchors',
    shape: 'anchor',
    color: '#1e3a5f',
    tint: '#d9e3ef',
    powerWord: 'HOLD',
    powerDesc: 'Win: tide does not rise',
  }),
  lanterns: Object.freeze({
    id: 'lanterns',
    name: 'Lanterns',
    shape: 'lantern',
    color: '#d47a1c',
    tint: '#fbe7ce',
    powerWord: 'LIGHT',
    powerDesc: 'Win: +2 damage',
  }),
  storms: Object.freeze({
    id: 'storms',
    name: 'Storms',
    shape: 'lightning',
    color: '#6b3fa0',
    tint: '#e7dcf6',
    powerWord: '+TIDE',
    powerDesc: 'Win: tide +1 extra',
  }),
});

export const GAME_RULES = Object.freeze({
  deckMinValue: 1,
  deckMaxValue: 12,
  buoyValue: 1,
  baseHandSize: 8,
  basePlayerHp: 24,
  baseTideStart: 2,
  minTide: 1,
  maxTide: 13,
  trumpFlatDamage: 4,
  minSameSuitDamage: 1,
  offSuitLossDamage: 1,
  shellBaseHeal: 2,
  lanternBonusDamage: 2,
  stormExtraTide: 1,
  baseDrownDamage: 1,
  relicChoicesCount: 3,
  defaultSeed: 7,
});

export const SHOT_MODES = Object.freeze(['cover', 'title', 'win', 'loss']);
