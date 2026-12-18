import { createRng, dealHandsFromShoe } from './cards-deck.js';
import { getCaptainByIndex } from './captains-ladder.js';
import { GAME_RULES, SUIT_ORDER } from './config.js';
import { summarizeRelics } from './harbour-relics.js';
import { applyTideRiseAndFlood, getStartingTide } from './tide-flood.js';

/**
 * Current Trump suit for the given trick index (0-based), honoring Bram Kelp's fixed Storms rule.
 */
export function getCurrentTrump(trickNumber, captain) {
  if (captain?.fixedTrump) {
    return captain.fixedTrump;
  }
  return SUIT_ORDER[trickNumber % SUIT_ORDER.length];
}

/**
 * Next trick's Trump suit for the gauge display.
 */
export function getNextTrump(trickNumber, captain) {
  return getCurrentTrump(trickNumber + 1, captain);
}

/**
 * Filter legal cards from a hand: any card when leading, or lead suit if held when following.
 */
export function getLegalCards(hand, leadCard) {
  if (!leadCard) {
    return hand.slice();
  }
  const matching = hand.filter((card) => card.suit === leadCard.suit);
  return matching.length > 0 ? matching : hand.slice();
}

export function isCardLegal(card, hand, leadCard) {
  if (!card) return false;
  return getLegalCards(hand, leadCard).some((c) => c.id === card.id);
}

/**
 * Resolve trick winner: higher same suit wins, trump beats non-trump, off-suit non-trump loses.
 */
export function resolveTrickWinner(leadCard, followCard, leader, trumpSuit) {
  const follower = leader === 'player' ? 'captain' : 'player';
  if (leadCard.suit === followCard.suit) {
    return followCard.value > leadCard.value ? follower : leader;
  }
  if (followCard.suit === trumpSuit && leadCard.suit !== trumpSuit) {
    return follower;
  }
  if (leadCard.suit === trumpSuit && followCard.suit !== trumpSuit) {
    return leader;
  }
  return leader;
}

/**
 * Compute full trick outcome (winner, base/bonus damage, heals) before tide rise.
 */
export function computeTrickOutcome({
  leadCard,
  followCard,
  leader,
  trumpSuit,
  captain,
  relicSummary,
}) {
  const winner = resolveTrickWinner(leadCard, followCard, leader, trumpSuit);
  const loser = winner === 'player' ? 'captain' : 'player';
  const winnerCard = winner === leader ? leadCard : followCard;
  const loserCard = winner === leader ? followCard : leadCard;
  const playerCard = leader === 'player' ? leadCard : followCard;

  let winType = 'off-suit';
  let baseDamage = GAME_RULES.offSuitLossDamage;
  if (winnerCard.suit === loserCard.suit) {
    winType = 'same-suit';
    baseDamage = Math.max(GAME_RULES.minSameSuitDamage, winnerCard.value - loserCard.value);
  } else if (winnerCard.suit === trumpSuit && loserCard.suit !== trumpSuit) {
    winType = 'trump-cut';
    baseDamage = GAME_RULES.trumpFlatDamage;
  }

  let damage = baseDamage;
  if (winnerCard.suit === 'lanterns') {
    damage += GAME_RULES.lanternBonusDamage;
    if (winner === 'player') {
      damage += relicSummary?.lanternDamageBonus ?? 0;
    }
  }
  if (winner === 'player' && winnerCard.suit === trumpSuit) {
    damage += relicSummary?.trumpDamageBonus ?? 0;
  }
  if (winner === 'captain') {
    damage += captain?.captainDamageBonus ?? 0;
  }

  let winnerHeal = 0;
  if (winnerCard.suit === 'shells') {
    const mult = winner === 'captain' ? (captain?.shellHealMultiplier ?? 1) : 1;
    const bonus = winner === 'player' ? (relicSummary?.shellHealBonus ?? 0) : 0;
    winnerHeal += GAME_RULES.shellBaseHeal * mult + bonus;
  }
  if (winner === 'player' && winnerCard.suit === 'anchors') {
    winnerHeal += relicSummary?.anchorWinHeal ?? 0;
  }

  const playerBuoyHeal = playerCard.isBuoy ? (relicSummary?.buoyPlayHeal ?? 0) : 0;

  return {
    winner,
    loser,
    winnerCard,
    loserCard,
    winType,
    baseDamage,
    damage,
    winnerHeal,
    playerBuoyHeal,
  };
}

/**
 * Apply damage to player HP, triggering Second Wind (revive at 6 HP) if available.
 */
export function applyPlayerDamage(hp, damage, reviveChargesRemaining) {
  if (damage <= 0) {
    return { hp, reviveChargesRemaining, revived: false };
  }
  const nextHp = hp - damage;
  if (nextHp <= 0 && reviveChargesRemaining > 0) {
    return {
      hp: 6,
      reviveChargesRemaining: reviveChargesRemaining - 1,
      revived: true,
    };
  }
  return {
    hp: nextHp,
    reviveChargesRemaining,
    revived: false,
  };
}

/**
 * Create initial duel state against a captain with owned relics and a deterministic seed.
 */
export function createDuelState({
  captain = getCaptainByIndex(0),
  relicIds = [],
  seed = GAME_RULES.defaultSeed,
  startingLeader = 'player',
} = {}) {
  const rng = createRng(seed);
  const relicSummary = summarizeRelics(relicIds);
  const playerMaxHp = GAME_RULES.basePlayerHp + relicSummary.maxHpBonus;
  const playerHandSize = GAME_RULES.baseHandSize + relicSummary.handSizeBonus;
  const captainMaxHp = captain.maxHp;
  const captainHandSize = captain.handSize;

  const deal = dealHandsFromShoe([], rng, playerHandSize, captainHandSize);
  const tide = getStartingTide(captain, relicSummary);

  return {
    seed,
    captain,
    relicIds: relicIds.slice(),
    relicSummary,
    round: 1,
    trickNumber: 0,
    tide,
    playerHp: playerMaxHp,
    playerMaxHp,
    captainHp: captainMaxHp,
    captainMaxHp,
    playerHandSize,
    captainHandSize,
    playerHand: deal.playerHand,
    captainHand: deal.captainHand,
    shoe: deal.shoe,
    playerTricks: 0,
    captainTricks: 0,
    playerDrownedTotal: 0,
    captainDrownedTotal: 0,
    playerDamageDealt: 0,
    captainDamageDealt: 0,
    leader: startingLeader,
    leadCard: null,
    followCard: null,
    freeDrownsRemaining: relicSummary.freeDrownsPerHand,
    reviveChargesRemaining: relicSummary.reviveCharges,
    status: 'playing',
    lastReport: null,
  };
}

/**
 * Resolve one complete trick (lead + follow) and subsequent Tide rise, drowning, and hand refill.
 * Accepts an explicit rng (or creates one derived from state) for deterministic shoe reshuffles.
 */
export function resolveFullTrick(state, leadCardId, followCardId, rng = createRng(state.seed + state.trickNumber + 1)) {
  if (state.status !== 'playing') {
    throw new Error(`Cannot play trick when duel status is "${state.status}"`);
  }

  const leaderHand = state.leader === 'player' ? state.playerHand : state.captainHand;
  const followerHand = state.leader === 'player' ? state.captainHand : state.playerHand;

  const leadCard = leaderHand.find((c) => c.id === leadCardId);
  if (!leadCard) {
    throw new Error(`Lead card "${leadCardId}" not found in ${state.leader} hand`);
  }
  const followCard = followerHand.find((c) => c.id === followCardId);
  if (!followCard || !isCardLegal(followCard, followerHand, leadCard)) {
    throw new Error(`Follow card "${followCardId}" is not legal to play against "${leadCard.id}"`);
  }

  const nextLeaderHand = leaderHand.filter((c) => c.id !== leadCard.id);
  const nextFollowerHand = followerHand.filter((c) => c.id !== followCard.id);
  let playerHand = state.leader === 'player' ? nextLeaderHand : nextFollowerHand;
  let captainHand = state.leader === 'player' ? nextFollowerHand : nextLeaderHand;

  const trumpSuit = getCurrentTrump(state.trickNumber, state.captain);
  const outcome = computeTrickOutcome({
    leadCard,
    followCard,
    leader: state.leader,
    trumpSuit,
    captain: state.captain,
    relicSummary: state.relicSummary,
  });

  let playerHp = state.playerHp;
  let captainHp = state.captainHp;
  let reviveChargesRemaining = state.reviveChargesRemaining;
  let revivedOnTrick = false;
  let revivedOnDrown = false;

  if (outcome.playerBuoyHeal > 0) {
    playerHp = Math.min(state.playerMaxHp, playerHp + outcome.playerBuoyHeal);
  }

  if (outcome.winner === 'player') {
    if (outcome.winnerHeal > 0) {
      playerHp = Math.min(state.playerMaxHp, playerHp + outcome.winnerHeal);
    }
    captainHp -= outcome.damage;
  } else {
    if (outcome.winnerHeal > 0) {
      captainHp = Math.min(state.captainMaxHp, captainHp + outcome.winnerHeal);
    }
    const dmgRes = applyPlayerDamage(playerHp, outcome.damage, reviveChargesRemaining);
    playerHp = dmgRes.hp;
    reviveChargesRemaining = dmgRes.reviveChargesRemaining;
    revivedOnTrick = dmgRes.revived;
  }

  const playerTricks = state.playerTricks + (outcome.winner === 'player' ? 1 : 0);
  const captainTricks = state.captainTricks + (outcome.winner === 'captain' ? 1 : 0);
  let playerDamageDealt = (state.playerDamageDealt ?? 0) + (outcome.winner === 'player' ? outcome.damage : 0);
  let captainDamageDealt = (state.captainDamageDealt ?? 0) + (outcome.winner === 'captain' ? outcome.damage : 0);

  let status = 'playing';
  if (playerHp <= 0) {
    status = 'loss';
  } else if (captainHp <= 0) {
    status = 'win';
  }

  let tide = state.tide;
  let flood = {
    tide,
    delta: 0,
    playerHand,
    captainHand,
    playerDrowned: [],
    captainDrowned: [],
    playerDrownDamage: 0,
    captainDrownDamage: 0,
    freeDrownsRemaining: state.freeDrownsRemaining,
  };

  if (status === 'playing') {
    flood = applyTideRiseAndFlood({
      tide,
      winner: outcome.winner,
      winnerCard: outcome.winnerCard,
      playerHand,
      captainHand,
      captain: state.captain,
      relicSummary: state.relicSummary,
      freeDrownsRemaining: state.freeDrownsRemaining,
    });
    tide = flood.tide;
    playerHand = flood.playerHand;
    captainHand = flood.captainHand;

    if (flood.captainDrownDamage > 0) {
      captainHp -= flood.captainDrownDamage;
    }
    if (flood.playerDrownDamage > 0) {
      const drownRes = applyPlayerDamage(playerHp, flood.playerDrownDamage, reviveChargesRemaining);
      playerHp = drownRes.hp;
      reviveChargesRemaining = drownRes.reviveChargesRemaining;
      revivedOnDrown = drownRes.revived;
    }

    if (playerHp <= 0) {
      status = 'loss';
    } else if (captainHp <= 0) {
      status = 'win';
    }
  }

  let round = state.round;
  let shoe = state.shoe;
  let freeDrownsRemaining = flood.freeDrownsRemaining;
  let newRoundDealt = false;

  if (status === 'playing' && (playerHand.length === 0 || captainHand.length === 0)) {
    round += 1;
    tide = getStartingTide(state.captain, state.relicSummary);
    freeDrownsRemaining = state.relicSummary.freeDrownsPerHand;
    const deal = dealHandsFromShoe(shoe, rng, state.playerHandSize, state.captainHandSize);
    playerHand = deal.playerHand;
    captainHand = deal.captainHand;
    shoe = deal.shoe;
    newRoundDealt = true;
  }

  const playerDrownedTotal = (state.playerDrownedTotal ?? 0) + flood.playerDrowned.length;
  const captainDrownedTotal = (state.captainDrownedTotal ?? 0) + flood.captainDrowned.length;
  playerDamageDealt += flood.captainDrownDamage;
  captainDamageDealt += flood.playerDrownDamage;

  const nextTrickNumber = state.trickNumber + 1;
  const report = {
    trickNumber: state.trickNumber,
    round: state.round,
    leader: state.leader,
    leadCard,
    followCard,
    trumpSuit,
    winner: outcome.winner,
    winType: outcome.winType,
    trickDamage: outcome.damage,
    winnerHeal: outcome.winnerHeal,
    playerBuoyHeal: outcome.playerBuoyHeal,
    tideBefore: state.tide,
    tideDelta: flood.delta,
    tideAfterTideRise: flood.tide,
    playerDrowned: flood.playerDrowned,
    captainDrowned: flood.captainDrowned,
    playerDrownDamage: flood.playerDrownDamage,
    captainDrownDamage: flood.captainDrownDamage,
    revived: revivedOnTrick || revivedOnDrown,
    newRoundDealt,
    status,
  };

  return {
    ...state,
    round,
    trickNumber: nextTrickNumber,
    tide,
    playerHp,
    captainHp,
    playerHand,
    captainHand,
    shoe,
    playerTricks,
    captainTricks,
    playerDrownedTotal,
    captainDrownedTotal,
    playerDamageDealt,
    captainDamageDealt,
    leader: outcome.winner,
    leadCard: null,
    followCard: null,
    freeDrownsRemaining,
    reviveChargesRemaining,
    status,
    lastReport: report,
  };
}
