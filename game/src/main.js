// Kota Lama Tide Archive — browser shell. Scales the fixed 1280x800 stage to
// the window, lays transparent DOM buttons over the exact rectangles the
// canvas draws (config.js RECTS), feeds mouse and keyboard into the state
// reducer, and plays the WebAudio bleeps the reducer asks for. With
// ?shot=start|keypad|clue|escape it stages a screenshot scene; with ?test=1
// it exposes the autopilot hook the headless checks drive. No network, no
// assets, no library.

import { STAGE, RECTS, PANELS, ITEMS, HOVER_LABELS, KEYPAD_KEYS, keypadKeyRect } from './config.js';
import { createState, act, tick, snapshot, hasItem } from './state.js';
import { drawScene, slotRect, panelButtonRects } from './render.js';
import { ArchiveAudio } from './audio.js';
import { stageShot } from './shots.js';

const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
const testMode = params.get('test') === '1';

const stage = document.getElementById('stage');
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const hotspotLayer = document.getElementById('hotspots');

const state = createState();
if (shotName) stageShot(shotName, state);
const audio = new ArchiveAudio();
audio.muted = state.muted;

const ui = { hoverId: null, hoverLabel: null, bestScore: loadBest() };

function loadBest() {
  try {
    const raw = localStorage.getItem('kota-lama-tide-archive-best');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return typeof parsed.score === 'number' ? parsed.score : null;
  } catch {
    return null;
  }
}
function saveBest() {
  if (state.phase !== 'won') return;
  try {
    const prev = loadBest();
    if (prev === null || state.finalScore > prev) {
      localStorage.setItem('kota-lama-tide-archive-best', JSON.stringify({
        score: state.finalScore,
        badges: state.finalBadges.filter((b) => b.earned).map((b) => b.id),
      }));
      ui.bestScore = state.finalScore;
    }
  } catch {
    // storage unavailable (private mode): the game still plays
  }
}

// --- DOM hotspots -------------------------------------------------------------
const buttons = new Map();
function addButton(id, rect, label, onActivate) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'hotspot';
  btn.dataset.testid = id;
  btn.setAttribute('aria-label', label);
  btn.style.left = `${rect.x}px`;
  btn.style.top = `${rect.y}px`;
  btn.style.width = `${rect.w}px`;
  btn.style.height = `${rect.h}px`;
  btn.addEventListener('click', (event) => {
    audio.ensure();
    onActivate(event);
    refresh();
  });
  btn.addEventListener('mouseenter', () => {
    ui.hoverId = id;
    ui.hoverLabel = HOVER_LABELS[id] || label;
    draw();
  });
  btn.addEventListener('mouseleave', () => {
    if (ui.hoverId === id) {
      ui.hoverId = null;
      ui.hoverLabel = null;
    }
    draw();
  });
  btn.addEventListener('focus', () => {
    ui.hoverId = id;
    ui.hoverLabel = HOVER_LABELS[id] || label;
    draw();
  });
  btn.addEventListener('blur', () => {
    if (ui.hoverId === id) {
      ui.hoverId = null;
      ui.hoverLabel = null;
    }
    draw();
  });
  hotspotLayer.appendChild(btn);
  buttons.set(id, btn);
  return btn;
}

function dispatch(action) {
  const result = act(state, action);
  audio.muted = state.muted;
  if (result && result.sound) audio.play(result.sound);
  if (state.phase === 'won') saveBest();
}

const CLICK_IDS = [
  'plaque', 'wand', 'cabinet', 'take-ruler', 'take-crank', 'sump', 'boards',
  'ledger', 'stamp', 'hatch', 'locker', 'take-float', 'pump', 'tube', 'plate',
];
for (const id of CLICK_IDS) {
  addButton(id, RECTS[id], HOVER_LABELS[id] || id, () => dispatch({ type: 'click', id }));
}
addButton('dial', RECTS.dial, HOVER_LABELS.dial, (event) =>
  dispatch({ type: 'click', id: 'dial', dir: event.shiftKey ? -1 : 1 }));
addButton('pump-button', RECTS['pump-button'], HOVER_LABELS['pump-button'], () =>
  dispatch({ type: 'click', id: 'pump-button' }));
addButton('btn-hint', RECTS['btn-hint'], HOVER_LABELS['btn-hint'], () => dispatch({ type: 'hint' }));
addButton('btn-pause', RECTS['btn-pause'], HOVER_LABELS['btn-pause'], () => dispatch({ type: 'toggle-pause' }));
addButton('btn-sound', RECTS['btn-sound'], HOVER_LABELS['btn-sound'], () => dispatch({ type: 'toggle-sound' }));
addButton('btn-calm', RECTS['btn-calm'], HOVER_LABELS['btn-calm'], () => dispatch({ type: 'toggle-calm' }));

ITEMS.forEach((item, i) => {
  addButton(`slot-${i}`, slotRect(i), `Select ${item.name}`, () =>
    dispatch({ type: 'select', item: item.id }));
});

KEYPAD_KEYS.forEach((key, i) => {
  addButton(`key-${key}`, keypadKeyRect(i), `Keypad ${key}`, () =>
    dispatch({ type: 'key', key }));
});

const panelRects = panelButtonRects();
for (const name of Object.keys(PANELS)) {
  addButton(`close-${name}`, panelRects[`close-${name}`], 'Close panel', () =>
    dispatch({ type: 'close-panel' }));
}
addButton('hint-next', panelRects['hint-next'], 'Next hint', () => dispatch({ type: 'hint' }));
addButton('hint-close', panelRects['hint-close'], 'Close hints', () => dispatch({ type: 'close-panel' }));
addButton('play-again', panelRects['play-again'], 'Play again', () => dispatch({ type: 'restart' }));
addButton('reset-best', panelRects['reset-best'], 'Reset best score', () => {
  try {
    localStorage.removeItem('kota-lama-tide-archive-best');
  } catch {
    // ignore
  }
  ui.bestScore = null;
});

// Which buttons exist in which state. Everything else is display:none, so
// Tab order only ever walks actionable controls.
function refresh() {
  const panel = state.panel;
  const won = state.phase === 'won';
  const visible = (id) => {
    if (id.startsWith('key-')) return panel === 'keypad';
    if (id === 'close-keypad') return panel === 'keypad';
    if (id === 'close-hint' || id === 'hint-next' || id === 'hint-close') return panel === 'hint';
    if (id === 'close-inspect-boards') return panel === 'inspect-boards';
    if (id === 'close-inspect') return panel !== null && panel.startsWith('inspect-') && panel !== 'inspect-boards';
    if (id === 'close-win' || id === 'play-again' || id === 'reset-best') return won;
    if (id === 'take-ruler') return state.cabinetOpen && !hasItem(state, 'ruler') && !panel && !won;
    if (id === 'take-crank') return state.cabinetOpen && !hasItem(state, 'crank') && !panel && !won;
    if (id === 'take-float') return state.floatLockerOpen && !hasItem(state, 'float') && !panel && !won;
    if (id.startsWith('slot-')) return !panel && !won;
    if (id.startsWith('btn-')) return true;
    return !panel && !won;
  };
  for (const [id, btn] of buttons) {
    btn.style.display = visible(id) ? 'block' : 'none';
  }
  draw();
}

function draw() {
  drawScene(ctx, state, ui);
}

// --- stage scaling --------------------------------------------------------------
function fitStage() {
  const scale = Math.min(window.innerWidth / STAGE.w, window.innerHeight / STAGE.h);
  stage.style.transform = `translate(-50%, -50%) scale(${scale})`;
}
window.addEventListener('resize', fitStage);
fitStage();

// --- keyboard -------------------------------------------------------------------
window.addEventListener('keydown', (event) => {
  const key = event.key;
  audio.ensure();
  if (state.panel === 'keypad' && /^[0-9]$/.test(key)) {
    dispatch({ type: 'key', key });
  } else if (state.panel === 'keypad' && key === 'Backspace') {
    // backspace deletes one digit: clear then re-enter the rest via reducer
    const rest = state.keypadBuffer.slice(0, -1);
    dispatch({ type: 'key', key: 'clear' });
    for (const digit of rest) dispatch({ type: 'key', key: digit });
    state.message = 'Keypad entry edited.';
  } else if (state.panel === 'keypad' && key === 'Enter'
    && !(document.activeElement instanceof HTMLButtonElement)) {
    dispatch({ type: 'key', key: 'enter' });
  } else if (key === 'Escape') {
    dispatch({ type: 'clear-selection' });
  } else if (key === 'h' || key === 'H') {
    dispatch({ type: 'hint' });
  } else if (key === 'p' || key === 'P') {
    dispatch({ type: 'toggle-pause' });
  } else if (key === 'm' || key === 'M') {
    dispatch({ type: 'toggle-sound' });
  } else if (key === 'r' || key === 'R') {
    dispatch({ type: 'toggle-calm' });
  } else if (/^[1-5]$/.test(key) && state.panel !== 'keypad') {
    dispatch({ type: 'select', item: ITEMS[Number(key) - 1].id });
  } else if ((key === 'ArrowLeft' || key === 'ArrowRight')
    && document.activeElement && document.activeElement.dataset.testid === 'dial') {
    event.preventDefault();
    dispatch({ type: 'dial', dir: key === 'ArrowRight' ? 1 : -1 });
  } else {
    return;
  }
  refresh();
});

// --- main loop --------------------------------------------------------------------
let last = performance.now();
function frame(now) {
  const dt = Math.min(100, now - last);
  last = now;
  if (!state.shotFrozen) {
    const result = tick(state, dt);
    if (result && result.sound) audio.play(result.sound);
  }
  draw();
  requestAnimationFrame(frame);
}
refresh();
requestAnimationFrame(frame);
window.__archiveReady = true;

// --- autopilot hook for headless checks (?test=1 only) -----------------------------
if (testMode) {
  window.__archiveTest = {
    reset() {
      dispatch({ type: 'restart' });
      refresh();
      return snapshot(state);
    },
    snapshot() {
      return snapshot(state);
    },
    advance(ms) {
      const result = tick(state, ms);
      if (result && result.sound) audio.play(result.sound);
      refresh();
      return snapshot(state);
    },
    act(action) {
      dispatch(action);
      refresh();
      return snapshot(state);
    },
  };
}
