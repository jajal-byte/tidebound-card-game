[![make.fun](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/jajal-byte/tidebound-card-game/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/jajal-byte/tidebound-card-game/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

# TIDEBOUND

A deterministic trick-taking card duel set on a rising harbour tide, built as a static zero-network Canvas2D + WebAudio browser game.

## Core Rules

- **Deck & Hands**: 48-card deck (4 suits: Shells, Anchors, Lanterns, Storms, values `1–12`), dealt `8v8` per hand.
- **Follow Suit & Rotating Trump**: Must follow lead suit if able. Trump rotates `Shells > Anchors > Lanterns > Storms` each trick.
- **Trick Resolution**: Higher card in the lead suit wins; Trump beats non-trump; off-suit non-trump loses. Winner leads next.
- **Damage & Suit Powers**:
  - Same-suit margin damage (min `1`), or flat `4` on a Trump cut.
  - **Shells** (`HEAL`): winner heals `2` HP.
  - **Anchors** (`HOLD`): Tide does **not** rise on win.
  - **Lanterns** (`FLARE`): `+2` trick damage on win.
  - **Storms** (`SURGE`): Tide rises `+1` extra on win.
- **Rising Tide & Drowning**: Tide starts at `2`. Each trick win raises Tide (`+1`, unless Anchors or Storms/captain modifiers apply). Every card in either hand with `value < Tide` drowns (discarded, owner loses `1` HP). Value `1` (`BUOY`) never drowns (except against Old Marrow).
- **8 Harbour Captains & 12 Relics**: Sequential duel ladder from Pippa Gull (`20` HP) to Admiral Drowne (`34` HP), drafting 1-of-3 stackable passive relics after each victory.

## Repository Structure

- `game/index.html` — Responsive `1280x800` static game shell.
- `game/src/config.js` — Palette, suits, rules constants.
- `game/src/cards-deck.js` — Seeded PRNG, 48-card deck, dealing helpers.
- `game/src/captains-ladder.js` — 8 Harbour Captains and sequential ladder state.
- `game/src/harbour-relics.js` — 12 stackable passive relics and 1-of-3 draft.
- `game/src/tide-flood.js` — Tide rise, Buoy immunity, and drowning resolution.
- `game/src/trick-rules.js` — Legal plays, trick winner/damage, and full duel state machine.
- `game/src/captain-ai.js` — Heuristic AI with seeded captain mistake rates.
- `main.ts` — Node 22 packager copying `game/` and `screenshots/` and generating `dossier.json` via `vendor/makefun-game.ts`.

## Running Checks (Stage 1)

```bash
node --test tests/stage1.test.mjs
MAKEFUN_OUTPUT_DIR=/tmp/tidebound-out node main.ts
```
