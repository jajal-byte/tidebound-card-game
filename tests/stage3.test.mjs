import test from 'node:test';
import assert from 'node:assert/strict';

import { createAudioSynth } from '../game/src/audio-synth.js';
import { CAPTAINS, createLadderState } from '../game/src/captains-ladder.js';
import { CANVAS_HEIGHT, CANVAS_WIDTH, PALETTE } from '../game/src/config.js';
import { RELICS } from '../game/src/harbour-relics.js';
import { drawRelicIcon, renderEndOverlay, renderTable, renderTitleScreen } from '../game/src/render-table.js';
import { createDuelState } from '../game/src/trick-rules.js';
import { startApp } from '../game/src/app.js';

function createMockCtx() {
  const texts = [];
  const fills = [];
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
    stroke() {},
    fillText(txt) {
      texts.push(String(txt));
    },
  };
  return { ctx, texts, fills };
}

test('audio-synth: safe headless operation and mute toggle', () => {
  const audio = createAudioSynth();
  assert.equal(audio.isMuted(), false);
  assert.equal(audio.toggleMute(), true);
  assert.equal(audio.isMuted(), true);
  assert.equal(audio.setMuted(false), false);

  audio.unlock();
  audio.playClick();
  audio.playCard();
  audio.playWin(true);
  audio.playLoseTrick();
  audio.playSplash(4);
  audio.playDrown(2);
  audio.playHeal();
  audio.playNewHand();
  audio.playFanfare(true);
  audio.playFanfare(false);
});

test('render-table Stage 3: relic icons, 1-of-3 relic draft, splashes, drown ghosts, mute button', () => {
  for (const relic of RELICS) {
    const rMock = createMockCtx();
    drawRelicIcon(rMock.ctx, relic, 40, 40, 60);
    assert.equal(rMock.fills.includes(PALETTE.coral), false, `Coral used in relic ${relic.id}`);
    assert.equal(rMock.fills.includes(PALETTE.gold), false, `Gold used in relic ${relic.id}`);
  }

  const state = createDuelState({ captain: CAPTAINS[0], relicIds: ['max_hp_4'], seed: 7 });
  const endMock = createMockCtx();
  const choices = RELICS.slice(0, 3);
  const hitboxes = renderEndOverlay(endMock.ctx, { ...state, status: 'win', captainHp: 0 }, 'pick_relic:0', choices);
  assert.equal(hitboxes.buttons.length, 4);
  assert.ok(endMock.texts.includes('DRAFT 1 OF 3 HARBOUR RELICS (Click card or press 1-3)'));
  assert.ok(endMock.texts.includes(choices[0].name));

  const tableMock = createMockCtx();
  const tLayout = renderTable(
    tableMock.ctx,
    state,
    {
      phase: 'trick_pause',
      muted: true,
      displayTide: 3.5,
      roundBanner: 'ROUND 2 — TIDE RESET & NEW HAND',
      splashes: [{ x: 420, y: 534, text: '-4 HP', kind: 'damage', progress: 0.4, seedOffset: 0 }],
      drownGhosts: [{ x: 300, y: 580, w: 112, h: 162, card: state.playerHand[0], isPlayer: true, captain: state.captain, tideAfter: 4, progress: 0.5 }],
    },
    2.0,
  );
  assert.equal(tLayout.buttons.some((b) => b.action === 'mute'), true);
  assert.ok(tableMock.texts.includes('SOUND: OFF (M)'));
  assert.ok(tableMock.texts.includes('-4 HP'));
  assert.ok(tableMock.texts.includes('ROUND 2 — TIDE RESET & NEW HAND'));

  const titleMock = createMockCtx();
  renderTitleScreen(titleMock.ctx, { ...createLadderState(), relicIds: ['max_hp_4', 'shell_heal_1'] }, null, 0);
  assert.ok(titleMock.texts.some((t) => t.includes('OWNED RELICS (2)')));
});

test('app.js full interactive state machine: title -> duel -> card play -> AI -> restart -> help -> mute', () => {
  const prevWindow = globalThis.window;
  const listeners = new Map();
  const canvasListeners = new Map();
  const timers = new Map();
  let nextTimerId = 1;
  let rafCallback = null;

  globalThis.window = {
    location: { search: '?seed=7' },
    addEventListener(type, fn) {
      listeners.set(type, fn);
    },
    removeEventListener(type) {
      listeners.delete(type);
    },
    setTimeout(fn) {
      const id = nextTimerId++;
      timers.set(id, fn);
      return id;
    },
    clearTimeout(id) {
      timers.delete(id);
    },
    requestAnimationFrame(fn) {
      rafCallback = fn;
      return 1;
    },
    cancelAnimationFrame() {
      rafCallback = null;
    },
  };

  const mock = createMockCtx();
  const fakeCanvas = {
    getContext() {
      return mock.ctx;
    },
    getBoundingClientRect() {
      return { left: 0, top: 0, width: CANVAS_WIDTH, height: CANVAS_HEIGHT };
    },
    addEventListener(type, fn) {
      canvasListeners.set(type, fn);
    },
    removeEventListener(type) {
      canvasListeners.delete(type);
    },
  };

  try {
    const controller = startApp(fakeCanvas);
    assert.ok(controller);
    rafCallback(100);
    assert.ok(mock.texts.includes('TIDEBOUND'));

    // Click PLAY DUEL button (center x=640, y=708)
    canvasListeners.get('click')({ clientX: 640, clientY: 708 });
    mock.texts.length = 0;
    rafCallback(200);
    assert.ok(mock.texts.includes('TIDE GAUGE'));
    assert.ok(mock.texts.includes('SOUND: ON (M)'));

    // Toggle mute with M key
    listeners.get('keydown')({ key: 'm', preventDefault() {} });
    mock.texts.length = 0;
    rafCallback(250);
    assert.ok(mock.texts.includes('SOUND: OFF (M)'));

    // Toggle Help with H key
    listeners.get('keydown')({ key: 'h', preventDefault() {} });
    mock.texts.length = 0;
    rafCallback(300);
    assert.ok(mock.texts.some((t) => t.includes('HARBOUR FIELD GUIDE')));
    listeners.get('keydown')({ key: 'h', preventDefault() {} });

    // Play card #1 via keyboard '1' and flush scheduled AI response + animations
    listeners.get('keydown')({ key: '1', preventDefault() {} });
    const pendingIds = Array.from(timers.keys());
    assert.ok(pendingIds.length >= 1);
    for (let step = 0; step < 5; step++) {
      for (const [id, fn] of Array.from(timers.entries())) {
        timers.delete(id);
        fn();
      }
    }
    mock.texts.length = 0;
    rafCallback(1800);
    assert.ok(mock.texts.includes('TRICK 2') || mock.texts.some((t) => t.includes('HARBOUR')));

    // Restart with R key
    listeners.get('keydown')({ key: 'r', preventDefault() {} });
    mock.texts.length = 0;
    rafCallback(2000);
    assert.ok(mock.texts.includes('TRICK 1'));

    controller.stop();
  } finally {
    globalThis.window = prevWindow;
  }
});
