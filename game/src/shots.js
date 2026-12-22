// Kota Lama Tide Archive — the four screenshot scenes behind
// ?shot=start|keypad|clue|escape. Each scene plays the real reducer forward
// from a fresh state with the same actions a player makes, then freezes the
// clock at a fixed reading, so every frame is the game's own code rendering
// a reachable state — never a mock-up.

import { act, tick } from './state.js';

function play(s, actions) {
  for (const action of actions) act(s, action);
}
const click = (id) => ({ type: 'click', id });
const select = (item) => ({ type: 'select', item });

// Lock 1: wand -> key from the sump -> cabinet -> ruler and crank in hand.
const OPEN_LOCK_1 = [
  click('wand'), select('wand'), click('sump'),
  select('key'), click('cabinet'),
  click('take-ruler'), click('take-crank'),
];

function freeze(s, activeMs, clockMs) {
  s.activeMs = activeMs;
  s.clockMs = clockMs;
  s.shotFrozen = true; // main.js holds the frame exactly in ?shot= scenes
}

export function stageShot(name, s) {
  if (name === 'keypad') {
    play(s, [...OPEN_LOCK_1, click('locker')]);
    freeze(s, 75400, 4200);
    return s;
  }
  if (name === 'clue') {
    play(s, [...OPEN_LOCK_1, select('ruler'), click('boards')]);
    freeze(s, 132000, 6800);
    return s;
  }
  if (name === 'escape') {
    play(s, [
      click('plaque'), { type: 'close-panel' },
      click('ledger'), { type: 'close-panel' },
      click('stamp'),
      ...OPEN_LOCK_1,
      select('ruler'), click('boards'), { type: 'close-panel' },
      click('locker'),
      { type: 'key', key: '4' }, { type: 'key', key: '7' }, { type: 'key', key: '2' },
      { type: 'key', key: 'enter' },
      click('take-float'),
      select('crank'), click('pump'),
      select('float'), click('tube'),
      { type: 'dial-set', cm: 60 },
      click('pump-button'),
    ]);
    tick(s, 1300); // let the pump settle at the collar; the bolt releases
    s.activeMs = 214000; // 3:34 used, inside the eight minutes
    act(s, click('hatch'));
    s.clockMs = 12400;
    s.shotFrozen = true;
    return s;
  }
  // start: the untouched room, timer ready at 08:00, inventory empty
  freeze(s, 0, 0);
  s.timerStarted = false;
  s.paused = false;
  return s;
}
