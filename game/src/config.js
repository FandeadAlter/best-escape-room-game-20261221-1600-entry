// Kota Lama Tide Archive — shared constants: stage geometry, the survey-board
// data the keypad code is derived from, item/badge/hint tables, and every
// rectangle both the canvas renderer and the DOM hotspots are built from, so
// what you see is exactly what you can click.

export const STAGE = { w: 1280, h: 800 };
export const HEADER = { x: 24, y: 16, w: 1232, h: 58 };
export const ROOM = { x: 24, y: 84, w: 1232, h: 610 };
export const MESSAGE_BAR = { x: 24, y: 698, w: 1232, h: 28 };
export const INVENTORY_BAR = { x: 24, y: 734, w: 1232, h: 54 };

export const CHALLENGE_MS = 480000; // the 8 minutes in the title
export const INITIAL_WATER_CM = 20;
export const RELEASE_CM = 60; // float ring rests in the brass collar here
export const DIAL_STOPS_CM = [0, 10, 20, 30, 40, 50, 60, 70, 80];
export const PUMP_MS = 1200;
export const KEY_RISE_MS = 400;

// The clue hidden in plain sight: three flood-survey boards. Their brass
// bands are measurements from one shared datum rail. The keypad code is
// derived from this same data, never stored as a separate answer string.
export const DATUM_Y = 430;
export const BOARD_PX_PER_CM = 3;
export const SURVEY_BOARDS = [
  { id: 'johar', label: 'JOHAR', heightCm: 40, x: 404 },
  { id: 'tawang', label: 'TAWANG', heightCm: 70, x: 536 },
  { id: 'kaligawe', label: 'KALIGAWE', heightCm: 20, x: 668 },
];
export const BOARD_W = 112;
export const BOARD_TOP = 170;
export const BOARD_BOTTOM = 446;
export const acceptedCode = () =>
  SURVEY_BOARDS.map((b) => String(b.heightCm / 10)).join('');
export const boardBandY = (board) => DATUM_Y - board.heightCm * BOARD_PX_PER_CM;

// Room water: one interpolated level. The float tube scale shares it.
export const WATER_FLOOR_Y = 680;
export const WATER_PX_PER_CM = 2;
export const waterY = (cm) => WATER_FLOOR_Y - cm * WATER_PX_PER_CM;

export const ITEMS = [
  { id: 'wand', name: 'Magnetic pickup wand', short: 'Pickup wand' },
  { id: 'key', name: 'Brass cabinet key', short: 'Brass key' },
  { id: 'ruler', name: 'Reference ruler', short: 'Ruler' },
  { id: 'crank', name: 'Pump crank', short: 'Pump crank' },
  { id: 'float', name: 'Cork float + ring', short: 'Cork float' },
];
export const itemName = (id) => (ITEMS.find((i) => i.id === id) || {}).name || id;

// Hotspot rectangles in stage coordinates. The renderer draws each object
// inside its rectangle; main.js places a transparent button over the same
// rectangle. Conditional buttons (take-*, keypad digits, panel buttons) are
// shown only in the states where they exist.
export const RECTS = {
  plaque: { x: 52, y: 106, w: 252, h: 64 },
  wand: { x: 76, y: 192, w: 48, h: 158 },
  cabinet: { x: 140, y: 218, w: 196, h: 256 },
  'take-ruler': { x: 152, y: 296, w: 82, h: 132 },
  'take-crank': { x: 242, y: 296, w: 82, h: 132 },
  sump: { x: 58, y: 604, w: 256, h: 80 },
  boards: { x: 392, y: 162, w: 404, h: 292 },
  ledger: { x: 512, y: 498, w: 158, h: 58 },
  stamp: { x: 692, y: 506, w: 72, h: 58 },
  hatch: { x: 932, y: 100, w: 272, h: 172 },
  locker: { x: 860, y: 304, w: 340, h: 180 },
  'take-float': { x: 892, y: 336, w: 150, h: 104 },
  pump: { x: 822, y: 508, w: 168, h: 170 },
  dial: { x: 836, y: 520, w: 96, h: 104 },
  'pump-button': { x: 830, y: 634, w: 152, h: 36 },
  tube: { x: 1026, y: 496, w: 76, h: 192 },
  plate: { x: 1114, y: 508, w: 102, h: 158 },
  'btn-hint': { x: 942, y: 23, w: 74, h: 44 },
  'btn-pause': { x: 1022, y: 23, w: 74, h: 44 },
  'btn-sound': { x: 1102, y: 23, w: 74, h: 44 },
  'btn-calm': { x: 1182, y: 23, w: 74, h: 44 },
};

export const PANELS = {
  keypad: { x: 356, y: 172, w: 404, h: 438 },
  hint: { x: 330, y: 238, w: 620, h: 224 },
  'inspect-boards': { x: 340, y: 156, w: 516, h: 308 },
  inspect: { x: 380, y: 214, w: 520, h: 252 },
  win: { x: 116, y: 182, w: 528, h: 412 },
};

// Keypad digit grid inside the keypad panel (3 columns x 4 rows).
export function keypadKeyRect(index) {
  const p = PANELS.keypad;
  const col = index % 3;
  const row = Math.floor(index / 3);
  return { x: p.x + 52 + col * 104, y: p.y + 196 + row * 56, w: 92, h: 46 };
}
export const KEYPAD_KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'clear', '0', 'enter'];

export const HOVER_LABELS = {
  plaque: 'Site plaque — inspect',
  wand: 'Magnetic pickup wand',
  cabinet: '1 · Tool cabinet',
  'take-ruler': 'Take the reference ruler',
  'take-crank': 'Take the pump crank',
  sump: 'Sump grate — something brass below',
  boards: 'Three flood-survey boards',
  ledger: 'Desk ledger — read',
  stamp: 'Red filing stamp',
  hatch: '3 · Roof exit hatch',
  locker: '2 · Emergency float locker — keypad',
  'take-float': 'Take the cork float',
  pump: 'Emergency pump console',
  dial: 'Pump dial — click to turn (Shift-click back, arrow keys too)',
  'pump-button': 'Pump to the dial level',
  tube: 'Float tube with brass release collar',
  plate: 'Instruction plate — read',
  'btn-hint': 'Hint (H) — each new hint costs 75 points',
  'btn-pause': 'Pause (P)',
  'btn-sound': 'Sound on/off (M)',
  'btn-calm': 'Reduced motion on/off (R)',
};

export const HINTS = {
  1: [
    'The cabinet key is trapped under the sump grate.',
    'The wand on the wall is made for retrieving metal.',
    'Take the wand, use it on the sump, then use the key on the cabinet.',
  ],
  2: [
    'The three town-name slats are survey records, not decoration.',
    'Measure their brass bands from the common baseline; follow the order printed on the locker.',
    'The readings are 40, 70, 20 cm. Enter their tens: 472.',
  ],
  3: [
    'The roof bolt responds to a floating ring, not to a dry floor.',
    'Install the crank and the float, then align the settled ring with the brass collar.',
    'Set the pump to 60 cm, pump, then click the roof hatch.',
  ],
};

export const BADGES = [
  { id: 'inside-eight', name: 'Inside Eight', how: 'Escape within 8 minutes' },
  { id: 'no-help', name: 'No Outside Help', how: 'Escape with zero hints' },
  { id: 'first-reading', name: 'First Reading', how: 'Open the locker with no wrong code' },
  { id: 'against-current', name: 'Against the Current', how: 'First pump goes straight to the collar' },
  { id: 'archivist', name: 'Archivist', how: 'Read plaque, ledger and stamp' },
];

export const PALETTE = {
  shadow: '#10282B',
  wall: '#506C65',
  wallLight: '#8A9B83',
  waterDark: '#174D58',
  waterLight: '#3F8990',
  brass: '#C69A4B',
  brassLight: '#F0D598',
  paper: '#E8DABD',
  cabinet: '#536248',
  rust: '#8D5540',
  red: '#B94E43',
  text: '#F4EDD9',
  ok: '#A4D9A4',
  ink: '#1d2b26',
};

export const OPENING_MESSAGE =
  'The roof is the only exit. Its bolt is cabled to the empty float tube.';
