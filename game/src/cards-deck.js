import { GAME_RULES, SUIT_META, SUIT_ORDER } from './config.js';

/**
 * Normalize an arbitrary integer or string into an unsigned 32-bit seed.
 * @param {number|string} seed
 * @returns {number}
 */
export function normalizeSeed(seed) {
  if (typeof seed === 'number' && Number.isFinite(seed)) {
    return (Math.trunc(seed) >>> 0) || 1;
  }
  const text = String(seed ?? GAME_RULES.defaultSeed);
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return (hash >>> 0) || 1;
}

/**
 * Deterministic Mulberry32 PRNG for seeded deals, AI mistakes, and relic drafts.
 * @param {number|string} seed
 */
export function createRng(seed = GAME_RULES.defaultSeed) {
  let state = normalizeSeed(seed);

  function next() {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function int(min, maxInclusive) {
    return min + Math.floor(next() * (maxInclusive - min + 1));
  }

  function pick(items) {
    if (!items || items.length === 0) return undefined;
    return items[int(0, items.length - 1)];
  }

  function shuffle(items) {
    const out = items.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = int(0, i);
      const tmp = out[i];
      out[i] = out[j];
      out[j] = tmp;
    }
    return out;
  }

  return { next, int, pick, shuffle };
}

/**
 * Build the canonical 48-card TIDEBOUND deck (4 suits x values 1..12).
 */
export function createDeck() {
  const deck = [];
  for (const suit of SUIT_ORDER) {
    const meta = SUIT_META[suit];
    for (let value = GAME_RULES.deckMinValue; value <= GAME_RULES.deckMaxValue; value++) {
      deck.push({
        id: `${suit}-${value}`,
        suit,
        value,
        isBuoy: value === GAME_RULES.buoyValue,
        powerWord: meta.powerWord,
      });
    }
  }
  return deck;
}

/**
 * Return a newly shuffled copy of the given deck (or a fresh 48-card deck).
 */
export function shuffleDeck(deck = createDeck(), rng = createRng()) {
  return rng.shuffle(deck);
}

/**
 * Sort a hand cleanly by suit order then ascending value.
 */
export function sortHand(hand) {
  return hand.slice().sort((a, b) => {
    const suitDiff = SUIT_ORDER.indexOf(a.suit) - SUIT_ORDER.indexOf(b.suit);
    if (suitDiff !== 0) return suitDiff;
    return a.value - b.value;
  });
}

/**
 * Deal hands from the current shoe, reshuffling a fresh 48-card deck if needed.
 * @returns {{ playerHand: Array, captainHand: Array, shoe: Array, reshuffled: boolean }}
 */
export function dealHandsFromShoe(shoe, rng, playerCount, captainCount) {
  const needed = playerCount + captainCount;
  let workingShoe = Array.isArray(shoe) ? shoe.slice() : [];
  let reshuffled = false;

  if (workingShoe.length < needed) {
    workingShoe = shuffleDeck(createDeck(), rng);
    reshuffled = true;
  }

  const playerHand = sortHand(workingShoe.slice(0, playerCount));
  const captainHand = sortHand(workingShoe.slice(playerCount, needed));
  const remainingShoe = workingShoe.slice(needed);

  return {
    playerHand,
    captainHand,
    shoe: remainingShoe,
    reshuffled,
  };
}

export function isBuoyCard(card) {
  return Boolean(card && card.value === GAME_RULES.buoyValue);
}

export function formatCardLabel(card) {
  if (!card) return '';
  const meta = SUIT_META[card.suit];
  const buoyTag = card.isBuoy ? ' BUOY' : '';
  return `${meta.name} ${card.value}${buoyTag} (${meta.powerWord})`;
}
