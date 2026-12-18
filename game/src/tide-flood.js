import { GAME_RULES } from './config.js';

/**
 * Compute starting tide for a round, factoring in captain rules and start-tide relics.
 */
export function getStartingTide(captain, relicSummary) {
  const base = captain?.startTide ?? GAME_RULES.baseTideStart;
  const reduction = relicSummary?.startTideReduction ?? 0;
  return Math.max(GAME_RULES.minTide, base - reduction);
}

/**
 * Compute how much Tide rises after a trick win.
 * Anchors win: Tide does NOT rise (0).
 * Storms win: +1 extra (unless player holds Lightning Rod).
 * Admiral Drowne win: base +2 instead of +1.
 */
export function computeTideDelta({ winner, winnerCard, captain, relicSummary }) {
  if (!winnerCard || winnerCard.suit === 'anchors') {
    return 0;
  }
  const baseRise = winner === 'captain' ? (captain?.tideOnCaptainWin ?? 1) : 1;
  let stormExtra = 0;
  if (winnerCard.suit === 'storms') {
    const blockedByRelic = winner === 'player' && Boolean(relicSummary?.negateOwnStormExtraTide);
    if (!blockedByRelic) {
      stormExtra = GAME_RULES.stormExtraTide;
    }
  }
  return baseRise + stormExtra;
}

/**
 * Determine whether a card in hand drowns at the given tide level.
 */
export function doesCardDrown(card, tide, captain) {
  if (!card || card.value >= tide) {
    return false;
  }
  if (card.isBuoy && !captain?.buoysDrown) {
    return false;
  }
  return true;
}

/**
 * Resolve drowned cards and HP damage for one side's hand at a given tide.
 */
export function resolveDrownsForHand({
  hand,
  tide,
  captain,
  isPlayer,
  freeDrownsRemaining = 0,
  captainDrownBonus = 0,
}) {
  const surviving = [];
  const drowned = [];
  let damage = 0;
  let freeLeft = freeDrownsRemaining;
  const perCardDamage = isPlayer
    ? (captain?.playerDrownDamage ?? GAME_RULES.baseDrownDamage)
    : (GAME_RULES.baseDrownDamage + captainDrownBonus);

  for (const card of hand) {
    if (doesCardDrown(card, tide, captain)) {
      drowned.push(card);
      if (isPlayer && freeLeft > 0) {
        freeLeft -= 1;
      } else {
        damage += perCardDamage;
      }
    } else {
      surviving.push(card);
    }
  }

  return {
    surviving,
    drowned,
    damage,
    freeDrownsRemaining: freeLeft,
  };
}

/**
 * Apply post-trick Tide rise and drown every card below the new Tide in both hands.
 */
export function applyTideRiseAndFlood({
  tide,
  winner,
  winnerCard,
  playerHand,
  captainHand,
  captain,
  relicSummary,
  freeDrownsRemaining,
}) {
  const delta = computeTideDelta({ winner, winnerCard, captain, relicSummary });
  if (delta <= 0) {
    return {
      tide,
      delta: 0,
      playerHand: playerHand.slice(),
      captainHand: captainHand.slice(),
      playerDrowned: [],
      captainDrowned: [],
      playerDrownDamage: 0,
      captainDrownDamage: 0,
      freeDrownsRemaining,
    };
  }

  const nextTide = Math.min(GAME_RULES.maxTide, tide + delta);
  const playerRes = resolveDrownsForHand({
    hand: playerHand,
    tide: nextTide,
    captain,
    isPlayer: true,
    freeDrownsRemaining,
    captainDrownBonus: 0,
  });
  const captainRes = resolveDrownsForHand({
    hand: captainHand,
    tide: nextTide,
    captain,
    isPlayer: false,
    freeDrownsRemaining: 0,
    captainDrownBonus: relicSummary?.captainDrownBonus ?? 0,
  });

  return {
    tide: nextTide,
    delta,
    playerHand: playerRes.surviving,
    captainHand: captainRes.surviving,
    playerDrowned: playerRes.drowned,
    captainDrowned: captainRes.drowned,
    playerDrownDamage: playerRes.damage,
    captainDrownDamage: captainRes.damage,
    freeDrownsRemaining: playerRes.freeDrownsRemaining,
  };
}
