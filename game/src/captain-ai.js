import { createRng } from './cards-deck.js';
import { computeTrickOutcome, getCurrentTrump, getLegalCards } from './trick-rules.js';

function isImmediateDrownRisk(card, tide, captain) {
  if (card.isBuoy && !captain?.buoysDrown) return false;
  return card.value <= tide;
}

function isSoonDrownRisk(card, tide, captain) {
  if (card.isBuoy && !captain?.buoysDrown) return false;
  return card.value <= tide + 1;
}

function countHandDrownRisks(hand, tide, captain, excludeCardId) {
  let count = 0;
  for (const c of hand) {
    if (c.id === excludeCardId) continue;
    if (isSoonDrownRisk(c, tide, captain)) count += 1;
  }
  return count;
}

export function isRivalLowHeavy(playerHand, tide) {
  if (!playerHand || playerHand.length === 0) return false;
  const threshold = Math.max(5, tide + 2);
  let lowCount = 0;
  for (const card of playerHand) {
    if (card.value <= threshold) lowCount += 1;
  }
  return lowCount / playerHand.length >= 0.5;
}

/**
 * Score a candidate legal card for the captain AI. Higher score = stronger tactical play.
 */
export function scoreCaptainCard(state, card) {
  const {
    captain,
    captainHand,
    captainHp,
    captainMaxHp,
    playerHand,
    tide,
    trickNumber,
    leadCard,
    relicSummary,
  } = state;
  const trumpSuit = getCurrentTrump(trickNumber, captain);
  const immediateRisk = isImmediateDrownRisk(card, tide, captain);
  const soonRisk = isSoonDrownRisk(card, tide, captain);
  const remainingRisks = countHandDrownRisks(captainHand, tide, captain, card.id);

  if (leadCard) {
    const outcome = computeTrickOutcome({
      leadCard,
      followCard: card,
      leader: 'player',
      trumpSuit,
      captain,
      relicSummary,
    });

    if (outcome.winner === 'captain') {
      let score = 100 - card.value * 3;
      if (card.suit === trumpSuit) {
        score -= 34;
        if (leadCard.value <= 4 && leadCard.suit !== 'lanterns') {
          score -= 12;
        }
      }
      if (immediateRisk) score += 26;
      else if (soonRisk) score += 14;

      score += outcome.damage * 4;
      if (captainHp < captainMaxHp) {
        score += outcome.winnerHeal * 5;
      }
      if (card.suit === 'anchors' && remainingRisks > 0) {
        score += 12 + remainingRisks * 4;
      }
      if (card.suit === 'storms' && remainingRisks > 1) {
        score -= 10;
      }
      return score;
    }

    // Losing follow: minimize trick damage, shed soon-drown lows, preserve trumps & high cards.
    let score = -outcome.damage * 11 - outcome.winnerHeal * 5;
    if (immediateRisk) score += 20;
    else if (soonRisk) score += 11;
    if (card.suit === trumpSuit) score -= 28;
    score -= card.value * 0.4;
    return score;
  }

  // Leading a trick
  const rivalLowHeavy = isRivalLowHeavy(playerHand, tide);
  let score = 0;

  if (rivalLowHeavy && card.suit !== trumpSuit && card.value >= 8) {
    score += 24 + (card.value - 8) * 3;
  }
  if (immediateRisk && card.suit !== trumpSuit) {
    score += 16;
  } else if (soonRisk && card.suit !== trumpSuit) {
    score += 8;
  }
  if (card.suit === trumpSuit) {
    score -= card.value >= 10 ? 10 : 24;
  }
  if (card.suit === 'shells' && captainHp < captainMaxHp) {
    score += 8 + (card.value >= 7 ? 6 : 0);
  }
  if (card.suit === 'lanterns' && card.value >= 8) {
    score += 8;
  }
  if (card.suit === 'anchors' && remainingRisks > 0 && card.value >= 6) {
    score += 10;
  }

  return score + card.value * 0.25;
}

/**
 * Choose a legal card for the AI captain, incorporating deterministic seeded mistake rates.
 * Higher-ranked captains make fewer mistakes.
 */
export function chooseCaptainCard(state, rng = createRng(state.seed + state.trickNumber * 17)) {
  const legalCards = getLegalCards(state.captainHand, state.leadCard);
  if (legalCards.length === 0) {
    throw new Error('Captain has no legal cards to play');
  }
  if (legalCards.length === 1) {
    return legalCards[0];
  }

  const scored = legalCards
    .map((card) => ({
      card,
      score: scoreCaptainCard(state, card),
    }))
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.card.id < b.card.id ? -1 : a.card.id > b.card.id ? 1 : 0;
    });

  const errorRate = state.captain?.aiErrorRate ?? 0;
  if (errorRate > 0 && rng.next() < errorRate) {
    const suboptimal = scored.slice(1);
    return rng.pick(suboptimal).card;
  }

  return scored[0].card;
}
