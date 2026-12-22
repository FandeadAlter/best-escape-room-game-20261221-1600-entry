// Kota Lama Tide Archive — the whole game as one state object and one action
// reducer. Mouse, keyboard, the ?shot= staging scenes and the ?test=1
// autopilot all drive this same reducer, so a screenshot or a test can never
// reach a state a player cannot.
//
// The chain: wand lifts the brass key from the sump (Lock 1, tool cabinet) ->
// the ruler reads the three survey boards, whose tens open the float locker
// (Lock 2, keypad) -> crank + cork float go into the pump and tube, and the
// room is deliberately flooded to 60 cm so the float ring rests in its brass
// collar and cables the roof bolt open (Lock 3). Draining is not the answer.

import {
  CHALLENGE_MS, INITIAL_WATER_CM, RELEASE_CM, DIAL_STOPS_CM,
  PUMP_MS, KEY_RISE_MS, HINTS, BADGES, OPENING_MESSAGE, acceptedCode, itemName,
} from './config.js';

export function createState() {
  return {
    phase: 'playing', // playing | won
    paused: false,
    muted: false,
    reducedMotion: false,
    timerStarted: false,
    activeMs: 0,
    clockMs: 0, // animation clock; frozen while paused, exact in shot scenes

    inventory: [],
    selectedItem: null,
    itemStatus: {}, // id -> USED | MOUNTED | INSTALLED

    keyRecovered: false,
    keyAnimMs: null,
    cabinetOpen: false,
    rulerMounted: false,
    floatLockerOpen: false,
    crankInstalled: false,
    floatInstalled: false,
    roofBoltOpen: false,
    hatchOpen: false,

    waterCm: INITIAL_WATER_CM,
    dialCm: INITIAL_WATER_CM,
    pumpAnim: null, // { from, to, t }
    keypadBuffer: '',
    keypadFlashMs: 0,
    wrongKeypadSubmissions: 0,
    incorrectPumpSettings: 0,
    completedPumpOperations: 0,
    firstPumpTargetCm: null,

    panel: null, // keypad | hint | inspect-boards | inspect-ledger | inspect-plaque | inspect-plate
    hintLock: null,
    hintIndex: null,
    revealedHints: [],
    inspected: [],
    message: OPENING_MESSAGE,

    finalScore: null,
    finalTimeMs: null,
    finalBadges: [],
  };
}

export const lockStates = (s) => [s.cabinetOpen, s.floatLockerOpen, s.roofBoltOpen];
export const earliestClosedLock = (s) =>
  !s.cabinetOpen ? 1 : !s.floatLockerOpen ? 2 : !s.roofBoltOpen ? 3 : null;
export const hasItem = (s, id) => s.inventory.includes(id);

export function scoreOf(s) {
  const seconds = Math.floor(s.activeMs / 1000);
  return Math.max(
    0,
    1500 - seconds - 75 * s.revealedHints.length
      - 25 * s.wrongKeypadSubmissions - 20 * s.incorrectPumpSettings,
  );
}

export function badgesOf(s) {
  const earned = {
    'inside-eight': s.activeMs < CHALLENGE_MS,
    'no-help': s.revealedHints.length === 0,
    'first-reading': s.floatLockerOpen && s.wrongKeypadSubmissions === 0,
    'against-current': s.firstPumpTargetCm === RELEASE_CM,
    archivist: ['plaque', 'ledger', 'stamp'].every((id) => s.inspected.includes(id)),
  };
  return BADGES.map((b) => ({ ...b, earned: !!earned[b.id] }));
}

function say(s, message, sound) {
  s.message = message;
  return { sound: sound || null };
}

function collect(s, id, message) {
  if (!hasItem(s, id)) s.inventory.push(id);
  return say(s, message, 'collect');
}

function inspect(s, id) {
  if (!s.inspected.includes(id)) s.inspected.push(id);
}

function startTimer(s) {
  s.timerStarted = true;
}

// --- individual hotspot behaviours -------------------------------------------

function clickWand(s) {
  if (hasItem(s, 'wand')) return say(s, 'The hook is empty; the wand is in your hand.');
  return collect(s, 'wand', 'Magnetic pickup wand taken. It reaches where fingers cannot.');
}

function clickSump(s) {
  if (s.keyRecovered) return say(s, 'Only dark water moves under the sump grate now.');
  if (s.selectedItem !== 'wand') {
    return say(s, 'A brass key is caught below the bars. Fingers will not reach it.');
  }
  s.keyRecovered = true;
  s.keyAnimMs = 0;
  s.itemStatus.wand = 'USED';
  s.selectedItem = null;
  if (!hasItem(s, 'key')) s.inventory.push('key');
  return say(s, 'The magnet clicks onto the brass key and lifts it clear.', 'collect');
}

function clickCabinet(s) {
  if (s.cabinetOpen) {
    const left = [!hasItem(s, 'ruler') && 'ruler', !hasItem(s, 'crank') && 'crank']
      .filter(Boolean);
    return say(s, left.length
      ? `The tool cabinet stands open. Still inside: ${left.join(' and ')}.`
      : 'The tool cabinet is empty now.');
  }
  if (s.selectedItem === 'key') {
    s.cabinetOpen = true;
    s.itemStatus.key = 'USED';
    s.selectedItem = null;
    return say(s, 'Lock 1 open. Maintenance tools recovered: a ruler and a pump crank.', 'lock');
  }
  if (s.selectedItem) return say(s, 'The cabinet has an ordinary key lock.', 'deny');
  return say(s, 'Lock 1: a steel tool cabinet with a brass keyhole.');
}

function clickBoards(s) {
  if (s.selectedItem === 'ruler' || s.rulerMounted) {
    if (!s.rulerMounted) {
      s.rulerMounted = true;
      s.itemStatus.ruler = 'MOUNTED';
      s.selectedItem = null;
    }
    s.panel = 'inspect-boards';
    return say(s, 'Against the datum rail the brass bands read 40, 70 and 20 cm.', 'select');
  }
  return say(s, 'Three weathered slats — JOHAR, TAWANG, KALIGAWE — each with a brass band and no scale.');
}

function clickLocker(s) {
  if (s.floatLockerOpen) {
    return say(s, hasItem(s, 'float')
      ? 'The emergency float locker is empty.'
      : 'Lock 2 open. The cork float waits inside.');
  }
  s.panel = 'keypad';
  s.keypadBuffer = '';
  return say(s, 'Lock 2: a three-digit keypad. The plaque names an order and a unit.');
}

function clickHatch(s) {
  if (s.roofBoltOpen) {
    s.hatchOpen = true;
    s.phase = 'won';
    s.panel = null;
    s.finalTimeMs = s.activeMs;
    s.finalScore = scoreOf(s);
    s.finalBadges = badgesOf(s);
    return say(s, 'Warm light, wet rungs, Semarang air. You are out.', 'escape');
  }
  return say(s, 'Lock 3: the roof bolt is cabled down to the float tube. It will not move by hand.');
}

function clickPumpConsole(s) {
  if (s.selectedItem === 'crank' && !s.crankInstalled) {
    s.crankInstalled = true;
    s.itemStatus.crank = 'INSTALLED';
    s.selectedItem = null;
    return say(s, 'Pump crank fitted to its socket.', 'collect');
  }
  if (!s.crankInstalled) return say(s, 'The pump console has an empty crank socket and a level dial.');
  if (!s.floatInstalled) return say(s, 'The crank turns, but the float interlock holds: the tube is empty.');
  return say(s, 'Set the dial, then press PUMP TO LEVEL.');
}

function clickTube(s) {
  if (s.selectedItem === 'float' && !s.floatInstalled) {
    s.floatInstalled = true;
    s.itemStatus.float = 'INSTALLED';
    s.selectedItem = null;
    return say(s, 'Cork float seated in the tube. The safety interlock clicks shut.', 'collect');
  }
  if (!s.floatInstalled) {
    return say(s, 'An empty glass tube. A brass collar waits partway up, cabled to the roof bolt.');
  }
  return say(s, 'The float rides the room water. Its ring must rest inside the brass collar.');
}

function clickDial(s, dir) {
  const i = DIAL_STOPS_CM.indexOf(s.dialCm);
  const next = DIAL_STOPS_CM[(i + dir + DIAL_STOPS_CM.length) % DIAL_STOPS_CM.length];
  s.dialCm = next;
  return say(s, `Pump dial set to ${next} cm.`, 'select');
}

function pressPump(s) {
  if (s.pumpAnim) return say(s, 'The pump is already running.');
  if (!s.crankInstalled || !s.floatInstalled) {
    const missing = [!s.crankInstalled && 'a crank', !s.floatInstalled && 'the float']
      .filter(Boolean).join(' and ');
    return say(s, `The interlock refuses: the pump still needs ${missing}.`, 'deny');
  }
  s.pumpAnim = { from: s.waterCm, to: s.dialCm, t: 0 };
  return say(s, s.dialCm > s.waterCm
    ? 'The pump groans — and the archive begins to fill.'
    : 'The pump pulls the water down.', 'pump');
}

function settlePump(s) {
  const target = s.pumpAnim.to;
  s.pumpAnim = null;
  s.waterCm = target;
  s.completedPumpOperations += 1;
  if (s.firstPumpTargetCm === null) s.firstPumpTargetCm = target;
  if (target === RELEASE_CM) {
    if (!s.roofBoltOpen) {
      s.roofBoltOpen = true;
      return say(s, 'The ring settles into the collar, the cable tightens, and the roof bolt slides open.', 'lock');
    }
    return say(s, 'The ring rests in the collar. The roof bolt stays open.');
  }
  s.incorrectPumpSettings += 1;
  return say(s, target < RELEASE_CM
    ? 'The ring floats below the release collar. The bolt does not move.'
    : 'The ring has risen past the release collar. The bolt does not move.', 'deny');
}

function keypadKey(s, key) {
  if (key === 'clear') {
    s.keypadBuffer = '';
    return say(s, 'Keypad cleared.', 'select');
  }
  if (key === 'enter') {
    if (s.keypadBuffer.length < 3) {
      return say(s, 'Three digits are needed before ENTER counts.', 'deny');
    }
    if (s.keypadBuffer === acceptedCode()) {
      s.floatLockerOpen = true;
      s.panel = null;
      s.keypadBuffer = '';
      return say(s, 'Lock 2 open. Inside: a cork float with a steel ring.', 'lock');
    }
    s.wrongKeypadSubmissions += 1;
    s.keypadFlashMs = 600;
    s.keypadBuffer = '';
    return say(s, 'The keypad flashes amber. That is not the survey reading.', 'wrong');
  }
  if (/^[0-9]$/.test(key) && s.keypadBuffer.length < 3) {
    s.keypadBuffer += key;
    return { sound: 'select' };
  }
  return { sound: null };
}

function revealHint(s) {
  const lock = earliestClosedLock(s);
  if (lock === null) {
    s.panel = null;
    return say(s, 'All three locks are open. Click the roof hatch.');
  }
  // Serve the earliest unopened lock, escalating; a re-read is free.
  if (s.hintLock !== lock) {
    s.hintLock = lock;
    s.hintIndex = null;
  }
  const revealedForLock = s.revealedHints.filter((h) => h.startsWith(`${lock}:`)).length;
  const next = Math.min(revealedForLock, HINTS[lock].length - 1);
  s.hintIndex = next;
  const tag = `${lock}:${next}`;
  if (!s.revealedHints.includes(tag)) s.revealedHints.push(tag);
  s.panel = 'hint';
  return say(s, `Hint for Lock ${lock} (${next + 1} of 3).`, 'select');
}

// --- the reducer --------------------------------------------------------------

const GAMEPLAY_CLICKS = new Set([
  'plaque', 'wand', 'cabinet', 'take-ruler', 'take-crank', 'sump', 'boards',
  'ledger', 'stamp', 'hatch', 'locker', 'take-float', 'pump', 'dial',
  'pump-button', 'tube', 'plate',
]);

export function act(s, action) {
  if (!action || typeof action.type !== 'string') return { sound: null };

  if (action.type === 'restart') {
    const keep = { muted: s.muted, reducedMotion: s.reducedMotion };
    Object.assign(s, createState(), keep);
    return { sound: 'select' };
  }
  if (action.type === 'toggle-pause') {
    if (s.phase === 'playing') s.paused = !s.paused;
    return { sound: 'select' };
  }
  if (action.type === 'toggle-sound') {
    s.muted = !s.muted;
    return { sound: null };
  }
  if (action.type === 'toggle-calm') {
    s.reducedMotion = !s.reducedMotion;
    return say(s, s.reducedMotion ? 'Reduced motion on: water jumps to its level.' : 'Reduced motion off.');
  }
  if (s.paused || s.phase === 'won') return { sound: null };

  if (action.type === 'select') {
    if (!hasItem(s, action.item)) return { sound: null };
    startTimer(s);
    s.selectedItem = s.selectedItem === action.item ? null : action.item;
    return say(s, s.selectedItem
      ? `${itemName(action.item)} selected — click where it belongs.`
      : 'Nothing selected.', 'select');
  }
  if (action.type === 'clear-selection') {
    s.selectedItem = null;
    if (s.panel) s.panel = null;
    return { sound: null };
  }
  if (action.type === 'close-panel') {
    s.panel = null;
    return { sound: 'select' };
  }
  if (action.type === 'hint') {
    startTimer(s);
    return revealHint(s);
  }
  if (action.type === 'key') {
    if (s.panel !== 'keypad') return { sound: null };
    startTimer(s);
    return keypadKey(s, action.key);
  }
  if (action.type === 'dial') {
    startTimer(s);
    return clickDial(s, action.dir < 0 ? -1 : 1);
  }
  if (action.type === 'dial-set') {
    if (!DIAL_STOPS_CM.includes(action.cm)) return { sound: null };
    startTimer(s);
    s.dialCm = action.cm;
    return say(s, `Pump dial set to ${action.cm} cm.`, 'select');
  }
  if (action.type !== 'click') return { sound: null };

  const id = action.id;
  if (GAMEPLAY_CLICKS.has(id)) startTimer(s);

  switch (id) {
    case 'plaque':
      inspect(s, 'plaque');
      s.panel = 'inspect-plaque';
      return say(s, 'The site plaque, brass on damp teak.');
    case 'wand': return clickWand(s);
    case 'sump': return clickSump(s);
    case 'cabinet': return clickCabinet(s);
    case 'take-ruler':
      if (!s.cabinetOpen || hasItem(s, 'ruler')) return { sound: null };
      return collect(s, 'ruler', 'Reference ruler taken. It belongs against the survey boards.');
    case 'take-crank':
      if (!s.cabinetOpen || hasItem(s, 'crank')) return { sound: null };
      return collect(s, 'crank', 'Pump crank taken. Heavy, greased, honest.');
    case 'boards': return clickBoards(s);
    case 'ledger':
      inspect(s, 'ledger');
      s.panel = 'inspect-ledger';
      return say(s, 'The desk ledger, open at the survey notes.');
    case 'stamp':
      inspect(s, 'stamp');
      return say(s, 'A red filing stamp: DUPLICATE. It changes paperwork, not machinery.');
    case 'hatch': return clickHatch(s);
    case 'locker': return clickLocker(s);
    case 'take-float':
      if (!s.floatLockerOpen || hasItem(s, 'float')) return { sound: null };
      return collect(s, 'float', 'Cork float with its steel ring taken.');
    case 'pump': return clickPumpConsole(s);
    case 'dial': return clickDial(s, action.dir < 0 ? -1 : 1);
    case 'pump-button': return pressPump(s);
    case 'tube': return clickTube(s);
    case 'plate':
      s.panel = 'inspect-plate';
      return say(s, 'The instruction plate beside the float tube.');
    default:
      return { sound: null };
  }
}

// Advance time: challenge clock, pump travel, key rise, keypad flash.
// Release is judged only when the pump settles, so passing through the
// collar level on the way to a higher setting never opens the bolt.
export function tick(s, dtMs) {
  if (!(dtMs > 0)) return { sound: null };
  let result = { sound: null };
  if (s.paused) return result;
  s.clockMs += dtMs;
  if (s.phase === 'playing' && s.timerStarted) s.activeMs += dtMs;
  if (s.keyAnimMs !== null) {
    s.keyAnimMs += dtMs;
    if (s.keyAnimMs >= KEY_RISE_MS) s.keyAnimMs = null;
  }
  if (s.keypadFlashMs > 0) s.keypadFlashMs = Math.max(0, s.keypadFlashMs - dtMs);
  if (s.pumpAnim) {
    s.pumpAnim.t += dtMs;
    const p = Math.min(1, s.pumpAnim.t / PUMP_MS);
    const eased = s.reducedMotion ? 1 : p * p * (3 - 2 * p);
    s.waterCm = s.pumpAnim.from + (s.pumpAnim.to - s.pumpAnim.from) * eased;
    if (p >= 1 || s.reducedMotion) result = settlePump(s);
  }
  return result;
}

export function snapshot(s) {
  return {
    phase: s.phase,
    paused: s.paused,
    activeMs: Math.round(s.activeMs),
    waterCm: Math.round(s.waterCm * 100) / 100,
    dialCm: s.dialCm,
    inventory: [...s.inventory],
    selectedItem: s.selectedItem,
    locks: lockStates(s),
    cabinetOpen: s.cabinetOpen,
    rulerMounted: s.rulerMounted,
    floatLockerOpen: s.floatLockerOpen,
    crankInstalled: s.crankInstalled,
    floatInstalled: s.floatInstalled,
    roofBoltOpen: s.roofBoltOpen,
    panel: s.panel,
    keypadBuffer: s.keypadBuffer,
    wrongKeypadSubmissions: s.wrongKeypadSubmissions,
    incorrectPumpSettings: s.incorrectPumpSettings,
    completedPumpOperations: s.completedPumpOperations,
    revealedHints: [...s.revealedHints],
    inspected: [...s.inspected],
    score: scoreOf(s),
    badges: badgesOf(s).filter((b) => b.earned).map((b) => b.id),
    message: s.message,
  };
}
