import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { CANVAS_HEIGHT, CANVAS_WIDTH, PALETTE, SUIT_META } from '../game/src/config.js';
import { CAPTAINS, createLadderState } from '../game/src/captains-ladder.js';
import { drawCard, drawSuitIcon } from '../game/src/render-cards.js';
import {
  computeTableLayout,
  computeTitleLayout,
  drawCaptainPortrait,
  renderEndOverlay,
  renderHelpOverlay,
  renderTable,
  renderTitleScreen,
} from '../game/src/render-table.js';
import { createDuelState } from '../game/src/trick-rules.js';

function createMockCtx() {
  const texts = [];
  const fills = [];
  const strokes = [];
  const gradient = { addColorStop() {} };
  const ctx = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    lineCap: 'butt',
    lineJoin: 'miter',
    font: '',
    textAlign: 'left',
    textBaseline: 'alphabetic',
    globalAlpha: 1,
    save() {},
    restore() {},
    translate() {},
    beginPath() {},
    closePath() {},
    moveTo() {},
    lineTo() {},
    quadraticCurveTo() {},
    bezierCurveTo() {},
    arc() {},
    ellipse() {},
    rect() {},
    clip() {},
    setLineDash() {},
    createLinearGradient() {
      return gradient;
    },
    fillRect() {
      fills.push(String(this.fillStyle));
    },
    fill() {
      fills.push(String(this.fillStyle));
    },
    stroke() {
      strokes.push(String(this.strokeStyle));
    },
    fillText(txt) {
      texts.push(String(txt));
    },
  };
  return { ctx, texts, fills, strokes };
}

test('config power words match HEAL / HOLD / LIGHT / +TIDE', () => {
  assert.equal(SUIT_META.shells.powerWord, 'HEAL');
  assert.equal(SUIT_META.anchors.powerWord, 'HOLD');
  assert.equal(SUIT_META.lanterns.powerWord, 'LIGHT');
  assert.equal(SUIT_META.storms.powerWord, '+TIDE');
});

test('render-cards draws suit icons, corner+centre values, power words, and coral -1HP waterline', () => {
  const { ctx, texts, fills } = createMockCtx();
  for (const suit of ['shells', 'anchors', 'lanterns', 'storms']) {
    drawSuitIcon(ctx, suit, 50, 50, 40);
  }

  // Low card (value 2 at tide 2) triggers waterline + coral -1HP badge
  drawCard(
    ctx,
    { id: 'lanterns-2', suit: 'lanterns', value: 2, isBuoy: false, powerWord: 'LIGHT' },
    { x: 100, y: 100, w: 112, h: 162 },
    { isTrump: true, tide: 2, captain: CAPTAINS[0], isPlayerCard: true },
  );
  assert.ok(texts.includes('2'));
  assert.ok(texts.includes('LANTERNS'));
  assert.ok(texts.includes('LIGHT'));
  assert.ok(texts.includes('TRUMP'));
  assert.ok(texts.includes('-1HP'));
  assert.ok(fills.includes(PALETTE.coral));
  assert.ok(fills.includes(PALETTE.gold));

  // Buoy card (value 1 at tide 5 vs Pippa) does NOT show coral -1HP badge
  const buoyMock = createMockCtx();
  drawCard(
    buoyMock.ctx,
    { id: 'shells-1', suit: 'shells', value: 1, isBuoy: true, powerWord: 'HEAL' },
    { x: 100, y: 100, w: 112, h: 162 },
    { isTrump: false, tide: 5, captain: CAPTAINS[0], isPlayerCard: true },
  );
  assert.ok(buoyMock.texts.includes('BUOY'));
  assert.equal(buoyMock.texts.includes('-1HP'), false);
});

test('render-table lays out 8v8 and 9v9 hands inside 1280x800 and draws all 8 portraits cleanly', () => {
  for (const captain of CAPTAINS) {
    const pMock = createMockCtx();
    drawCaptainPortrait(pMock.ctx, captain, 60, 60, 64, false);
    assert.equal(pMock.fills.includes(PALETTE.coral), false, `Coral used in portrait of ${captain.name}`);
    assert.equal(pMock.fills.includes(PALETTE.gold), false, `Gold used in portrait of ${captain.name}`);
  }

  const state = createDuelState({
    captain: CAPTAINS[5], // Ines Gale (9 cards)
    relicIds: ['hand_size_9'], // Player 9 cards
    seed: 7,
  });
  const layout = computeTableLayout(state);
  assert.equal(layout.playerCardRects.length, 9);
  assert.equal(layout.captainCardRects.length, 9);

  for (const rect of [...layout.playerCardRects, ...layout.captainCardRects]) {
    assert.ok(rect.x >= 220 && rect.x + rect.w <= CANVAS_WIDTH);
    assert.ok(rect.y >= 0 && rect.y + rect.h <= CANVAS_HEIGHT);
  }

  const { ctx, texts } = createMockCtx();
  renderTable(ctx, state, { phase: 'player_turn', statusLine: 'Your lead' }, 1.5);
  assert.ok(texts.includes('TIDE GAUGE'));
  assert.ok(texts.includes('TRUMP NOW'));
  assert.ok(texts.some((t) => t.includes('Ines Gale')));

  const titleMock = createMockCtx();
  const titleLayout = renderTitleScreen(titleMock.ctx, createLadderState(), 'play', 0.5);
  assert.equal(titleLayout.captainCards.length, 8);
  assert.ok(titleMock.texts.includes('TIDEBOUND'));
  assert.ok(titleMock.texts.includes('PLAY DUEL'));

  const helpMock = createMockCtx();
  renderHelpOverlay(helpMock.ctx, state);
  assert.ok(helpMock.texts.some((t) => t.includes('HARBOUR FIELD GUIDE')));

  const endMock = createMockCtx();
  const endLayout = renderEndOverlay(endMock.ctx, { ...state, status: 'win', captainHp: 0 });
  assert.equal(endLayout.buttons.length, 2);
});

test('game/index.html references existing module src/app.js without http/eval', () => {
  const html = readFileSync(join(process.cwd(), 'game', 'index.html'), 'utf8');
  assert.ok(html.includes('src="src/app.js"'));
  assert.equal(/https?:\/\//i.test(html), false);
});
