// Kota Lama Tide Archive — canvas renderer. One fixed frame: header with the
// three lock lamps, the flooded archive room, a message strip, and the
// five-slot inventory. Every object is drawn inside the same rectangle that
// main.js turns into a DOM hotspot (see RECTS in config.js), and every label
// is real readable text, sized to survive a contact-sheet thumbnail.

import {
  STAGE, HEADER, ROOM, MESSAGE_BAR, INVENTORY_BAR, RECTS, PANELS, ITEMS,
  SURVEY_BOARDS, BOARD_W, BOARD_TOP, BOARD_BOTTOM, DATUM_Y, boardBandY,
  waterY, RELEASE_CM, DIAL_STOPS_CM, CHALLENGE_MS, PALETTE, HINTS,
  keypadKeyRect, KEYPAD_KEYS,
} from './config.js';
import { scoreOf, lockStates, hasItem } from './state.js';

const SERIF = 'Georgia, "Times New Roman", serif';
const SANS = 'system-ui, "Segoe UI", "DejaVu Sans", sans-serif';
const MONO = 'ui-monospace, "DejaVu Sans Mono", monospace';
const P = PALETTE;

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
function fillRr(ctx, x, y, w, h, r, fill) {
  rr(ctx, x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}
function strokeRr(ctx, x, y, w, h, r, stroke, width) {
  rr(ctx, x, y, w, h, r);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width || 2;
  ctx.stroke();
}
function txt(ctx, str, x, y, size, color, align, weight, font) {
  ctx.font = `${weight || 600} ${size}px ${font || SANS}`;
  ctx.fillStyle = color;
  ctx.textAlign = align || 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}
function line(ctx, x1, y1, x2, y2, color, width) {
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.strokeStyle = color;
  ctx.lineWidth = width || 2;
  ctx.stroke();
}
function circle(ctx, x, y, r, fill) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}
function shadow(ctx, x, y, w, h) {
  fillRr(ctx, x + 7, y + 9, w, h, 8, 'rgba(6,20,22,0.35)');
}
function chip(ctx, cx, y, label, accent) {
  ctx.font = `700 15px ${SANS}`;
  const w = ctx.measureText(label).width + 22;
  fillRr(ctx, cx - w / 2, y - 13, w, 26, 13, 'rgba(13,32,34,0.88)');
  strokeRr(ctx, cx - w / 2, y - 13, w, 26, 13, accent || P.brass, 1.5);
  txt(ctx, label, cx, y + 1, 15, P.text, 'center', 700);
}
function wrap(ctx, text, x, y, maxW, size, color, lineH, weight) {
  ctx.font = `${weight || 500} ${size}px ${SANS}`;
  const words = text.split(' ');
  let row = '';
  let cy = y;
  for (const word of words) {
    const test = row ? `${row} ${word}` : word;
    if (ctx.measureText(test).width > maxW && row) {
      txt(ctx, row, x, cy, size, color, 'left', weight || 500);
      row = word;
      cy += lineH;
    } else row = test;
  }
  if (row) txt(ctx, row, x, cy, size, color, 'left', weight || 500);
  return cy;
}
export const fmtClock = (ms) => {
  const total = Math.max(0, Math.ceil(ms / 1000));
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
};
export const slotRect = (i) => ({ x: 24 + i * 249, y: INVENTORY_BAR.y, w: 236, h: 54 });

// Panel button rectangles, shared with main.js for the DOM buttons.
export function panelButtonRects() {
  const out = {};
  for (const [name, p] of Object.entries(PANELS)) {
    out[`close-${name}`] = { x: p.x + p.w - 48, y: p.y + 10, w: 38, h: 38 };
  }
  const hint = PANELS.hint;
  out['hint-next'] = { x: hint.x + hint.w - 252, y: hint.y + hint.h - 58, w: 150, h: 42 };
  out['hint-close'] = { x: hint.x + hint.w - 92, y: hint.y + hint.h - 58, w: 72, h: 42 };
  const win = PANELS.win;
  out['play-again'] = { x: win.x + 36, y: win.y + win.h - 66, w: 210, h: 48 };
  out['reset-best'] = { x: win.x + win.w - 196, y: win.y + win.h - 66, w: 160, h: 48 };
  return out;
}

// --- item icons (inventory + in-world) ---------------------------------------
export function drawItemIcon(ctx, id, cx, cy, scale) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  ctx.lineCap = 'round';
  if (id === 'wand') {
    fillRr(ctx, -5, -26, 10, 20, 4, P.red);
    line(ctx, 0, -6, 0, 16, '#cfd8d2', 5);
    ctx.beginPath();
    ctx.arc(0, 22, 8, Math.PI, 0);
    ctx.strokeStyle = P.brassLight;
    ctx.lineWidth = 5;
    ctx.stroke();
    line(ctx, -8, 22, -8, 30, P.brassLight, 5);
    line(ctx, 8, 22, 8, 30, P.brassLight, 5);
  } else if (id === 'key') {
    ctx.beginPath();
    ctx.arc(-14, 0, 10, 0, Math.PI * 2);
    ctx.strokeStyle = P.brassLight;
    ctx.lineWidth = 6;
    ctx.stroke();
    line(ctx, -5, 0, 24, 0, P.brass, 7);
    line(ctx, 16, 0, 16, 10, P.brass, 6);
    line(ctx, 24, 0, 24, 13, P.brass, 6);
  } else if (id === 'ruler') {
    fillRr(ctx, -26, -8, 52, 16, 2, '#e3c878');
    strokeRr(ctx, -26, -8, 52, 16, 2, '#8a6d2f', 1.5);
    for (let i = 0; i <= 10; i += 1) {
      const x = -22 + i * 4.4;
      line(ctx, x, -8, x, i % 5 === 0 ? 2 : -2, '#6b5320', 1.4);
    }
  } else if (id === 'crank') {
    circle(ctx, -8, 6, 13, '#77827c');
    circle(ctx, -8, 6, 6, '#3c4a44');
    line(ctx, -8, 6, 12, -14, '#aeb8b0', 6);
    line(ctx, 12, -14, 24, -14, P.rust, 8);
    circle(ctx, 24, -14, 5, '#c47a55');
  } else if (id === 'float') {
    ctx.beginPath();
    ctx.ellipse(0, 8, 24, 13, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#c99e63';
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(0, 3, 24, 11, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#e0b978';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -12, 11, 0, Math.PI * 2);
    ctx.strokeStyle = '#d7dee2';
    ctx.lineWidth = 5;
    ctx.stroke();
  }
  ctx.restore();
}

// --- header / message / inventory --------------------------------------------
function drawPadlock(ctx, cx, cy, open, number) {
  circle(ctx, cx, cy, 25, open ? '#234d33' : '#3a2f22');
  ctx.beginPath();
  ctx.arc(cx, cy, 25, 0, Math.PI * 2);
  ctx.strokeStyle = open ? P.ok : P.brass;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.beginPath();
  if (open) ctx.arc(cx - 3, cy - 6, 9, Math.PI * 0.95, Math.PI * 2.05);
  else ctx.arc(cx, cy - 6, 9, Math.PI, 0);
  ctx.strokeStyle = open ? P.ok : P.brassLight;
  ctx.lineWidth = 4;
  ctx.stroke();
  fillRr(ctx, cx - 11, cy - 6, 22, 18, 3, open ? P.ok : P.brass);
  circle(ctx, cx, cy + 2, 3.4, P.shadow);
  txt(ctx, String(number), cx, cy + 17, 12, open ? P.ok : P.brassLight, 'center', 800);
}

function drawHeader(ctx, s) {
  fillRr(ctx, HEADER.x, HEADER.y, HEADER.w, HEADER.h, 10, '#14333a');
  strokeRr(ctx, HEADER.x, HEADER.y, HEADER.w, HEADER.h, 10, 'rgba(198,154,75,0.55)', 1.5);
  txt(ctx, 'KOTA LAMA TIDE ARCHIVE', 42, 38, 25, P.text, 'left', 800, SERIF);
  txt(ctx, 'Semarang flood-survey office · 3 locks · 8 minutes · 5 badges', 43, 62, 14, '#b9cdc2', 'left', 600);
  const locks = lockStates(s);
  locks.forEach((open, i) => drawPadlock(ctx, 538 + i * 58, 45, open, i + 1));
  const remaining = CHALLENGE_MS - s.activeMs;
  if (remaining > 0 || !s.timerStarted) {
    txt(ctx, fmtClock(Math.max(0, remaining)), 774, 40, 31, P.text, 'center', 800, MONO);
    txt(ctx, s.timerStarted ? 'LEFT' : 'READY', 774, 64, 11, '#9fb8ab', 'center', 700);
  } else {
    txt(ctx, 'OVERTIME', 774, 38, 21, '#ff9d8a', 'center', 800, MONO);
    txt(ctx, `+${fmtClock(-remaining)}`, 774, 62, 14, '#ff9d8a', 'center', 700, MONO);
  }
  txt(ctx, String(s.phase === 'won' ? s.finalScore : scoreOf(s)), 882, 40, 27, P.brassLight, 'center', 800, MONO);
  txt(ctx, 'SCORE', 882, 64, 11, '#9fb8ab', 'center', 700);
  const buttons = [
    ['btn-hint', 'HINT', false],
    ['btn-pause', s.paused ? 'RESUME' : 'PAUSE', s.paused],
    ['btn-sound', s.muted ? 'MUTED' : 'SOUND', s.muted],
    ['btn-calm', s.reducedMotion ? 'CALM ✓' : 'CALM', s.reducedMotion],
  ];
  for (const [id, label, active] of buttons) {
    const r = RECTS[id];
    fillRr(ctx, r.x, r.y, r.w, r.h, 8, active ? '#5c4a24' : '#1e454e');
    strokeRr(ctx, r.x, r.y, r.w, r.h, 8, P.brass, 1.5);
    txt(ctx, label, r.x + r.w / 2, r.y + r.h / 2 + 1, label.length > 5 ? 13 : 15, P.text, 'center', 800);
  }
}

function drawMessage(ctx, s, ui) {
  fillRr(ctx, MESSAGE_BAR.x, MESSAGE_BAR.y, MESSAGE_BAR.w, MESSAGE_BAR.h, 8, 'rgba(10,28,31,0.92)');
  strokeRr(ctx, MESSAGE_BAR.x, MESSAGE_BAR.y, MESSAGE_BAR.w, MESSAGE_BAR.h, 8, 'rgba(198,154,75,0.4)', 1);
  const text = ui.hoverLabel || s.message;
  txt(ctx, text, 40, MESSAGE_BAR.y + 15, 17, P.text, 'left', 600);
  const right = s.selectedItem
    ? `Selected: ${ITEMS.find((i) => i.id === s.selectedItem).short}`
    : 'Click objects · 1–5 select · H hint · P pause';
  txt(ctx, right, 1240, MESSAGE_BAR.y + 15, 14, '#9fb8ab', 'right', 600);
}

function drawInventory(ctx, s) {
  ITEMS.forEach((item, i) => {
    const r = slotRect(i);
    const owned = hasItem(s, item.id);
    const selected = s.selectedItem === item.id;
    fillRr(ctx, r.x, r.y, r.w, r.h, 9, owned ? '#173b42' : 'rgba(16,40,43,0.65)');
    if (selected) {
      strokeRr(ctx, r.x - 1, r.y - 1, r.w + 2, r.h + 2, 10, P.brassLight, 3.5);
    } else if (owned) {
      strokeRr(ctx, r.x, r.y, r.w, r.h, 9, 'rgba(198,154,75,0.75)', 1.5);
    } else {
      ctx.save();
      ctx.setLineDash([6, 5]);
      strokeRr(ctx, r.x, r.y, r.w, r.h, 9, 'rgba(159,184,171,0.5)', 1.5);
      ctx.restore();
    }
    txt(ctx, String(i + 1), r.x + 14, r.y + 14, 12, '#9fb8ab', 'center', 800, MONO);
    if (owned) {
      drawItemIcon(ctx, item.id, r.x + 42, r.y + 28, 0.82);
      txt(ctx, item.short, r.x + 78, r.y + 20, 16.5, P.text, 'left', 700);
      const status = s.itemStatus[item.id];
      txt(ctx, status || 'in hand', r.x + 78, r.y + 41, 13, status ? P.ok : '#9fb8ab', 'left', 700);
    } else {
      txt(ctx, 'EMPTY', r.x + r.w / 2, r.y + 28, 15, 'rgba(159,184,171,0.75)', 'center', 700);
    }
  });
}

// --- room ---------------------------------------------------------------------
function drawWallAndFloor(ctx) {
  const g = ctx.createLinearGradient(0, ROOM.y, 0, ROOM.y + ROOM.h);
  g.addColorStop(0, '#5d7a6e');
  g.addColorStop(0.55, P.wall);
  g.addColorStop(1, '#33504c');
  fillRr(ctx, ROOM.x, ROOM.y, ROOM.w, ROOM.h, 10, g);
  // damp patches
  ctx.fillStyle = 'rgba(24,52,50,0.20)';
  for (const [x, y, rx, ry] of [[220, 560, 210, 90], [640, 150, 300, 60], [1120, 600, 190, 80], [420, 640, 260, 60]]) {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // wall panel seams + top beam + pilasters
  ctx.strokeStyle = 'rgba(16,40,43,0.35)';
  ctx.lineWidth = 2;
  for (const x of [356, 812]) line(ctx, x, ROOM.y + 8, x, 612, 'rgba(16,40,43,0.35)', 2);
  fillRr(ctx, ROOM.x, ROOM.y, ROOM.w, 18, 8, '#2c443f');
  fillRr(ctx, ROOM.x, ROOM.y + 16, ROOM.w, 4, 2, 'rgba(240,213,152,0.35)');
  // floor tiles
  const fg = ctx.createLinearGradient(0, 612, 0, 694);
  fg.addColorStop(0, '#3d5a55');
  fg.addColorStop(1, '#223d3c');
  ctx.fillStyle = fg;
  ctx.fillRect(ROOM.x + 2, 612, ROOM.w - 4, 80);
  ctx.strokeStyle = 'rgba(10,28,31,0.5)';
  for (let x = 84; x < 1256; x += 86) line(ctx, x, 612, x - 26, 694, 'rgba(10,28,31,0.45)', 2);
  line(ctx, ROOM.x + 2, 648, ROOM.x + ROOM.w - 2, 648, 'rgba(10,28,31,0.45)', 2);
  fillRr(ctx, ROOM.x + 2, 600, ROOM.w - 4, 12, 3, '#2c443f');
  strokeRr(ctx, ROOM.x, ROOM.y, ROOM.w, ROOM.h, 10, 'rgba(198,154,75,0.5)', 2);
}

function drawPlaque(ctx) {
  const r = RECTS.plaque;
  shadow(ctx, r.x, r.y, r.w, r.h);
  const g = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
  g.addColorStop(0, '#6d5136');
  g.addColorStop(1, '#4c3823');
  fillRr(ctx, r.x, r.y, r.w, r.h, 6, g);
  strokeRr(ctx, r.x + 5, r.y + 5, r.w - 10, r.h - 10, 4, P.brass, 2);
  txt(ctx, 'KOTA LAMA', r.x + r.w / 2, r.y + 22, 23, P.paper, 'center', 800, SERIF);
  txt(ctx, 'TIDE SURVEY ARCHIVE · SEMARANG', r.x + r.w / 2, r.y + 46, 13.5, P.brassLight, 'center', 700);
}

function drawWandOnWall(ctx, s) {
  const r = RECTS.wand;
  circle(ctx, r.x + 24, r.y + 6, 6, P.brass);
  if (hasItem(s, 'wand')) {
    txt(ctx, 'hook', r.x + 24, r.y + 30, 12, 'rgba(244,237,217,0.55)', 'center', 600);
    return;
  }
  drawItemIcon(ctx, 'wand', r.x + 24, r.y + 74, 2.1);
  chip(ctx, r.x + 26, r.y + 146, 'PICKUP WAND');
}

function drawCabinet(ctx, s) {
  const r = RECTS.cabinet;
  shadow(ctx, r.x, r.y, r.w, r.h);
  const g = ctx.createLinearGradient(r.x, r.y, r.x + r.w, r.y);
  g.addColorStop(0, '#64755a');
  g.addColorStop(0.5, P.cabinet);
  g.addColorStop(1, '#42513c');
  fillRr(ctx, r.x, r.y, r.w, r.h, 8, g);
  strokeRr(ctx, r.x, r.y, r.w, r.h, 8, '#2c3828', 3);
  chip(ctx, r.x + r.w / 2, r.y + 24, '1 · TOOLS', s.cabinetOpen ? P.ok : P.brass);
  if (!s.cabinetOpen) {
    strokeRr(ctx, r.x + 16, r.y + 48, r.w - 32, r.h - 66, 6, 'rgba(16,40,43,0.55)', 2.5);
    for (let i = 0; i < 4; i += 1) {
      fillRr(ctx, r.x + 34, r.y + 70 + i * 16, r.w - 68, 6, 3, 'rgba(16,40,43,0.45)');
    }
    circle(ctx, r.x + r.w / 2, r.y + 178, 27, P.brass);
    circle(ctx, r.x + r.w / 2, r.y + 178, 20, '#a67c34');
    circle(ctx, r.x + r.w / 2, r.y + 170, 8, P.shadow);
    fillRr(ctx, r.x + r.w / 2 - 5, r.y + 170, 10, 22, 4, P.shadow);
    txt(ctx, 'KEY LOCK', r.x + r.w / 2, r.y + 224, 14, P.paper, 'center', 700);
  } else {
    fillRr(ctx, r.x + 14, r.y + 46, r.w - 28, r.h - 62, 6, '#22301f');
    line(ctx, r.x + 14, r.y + 150, r.x + r.w - 14, r.y + 150, '#55654c', 6);
    // swung door
    ctx.beginPath();
    ctx.moveTo(r.x, r.y + 40);
    ctx.lineTo(r.x - 34, r.y + 62);
    ctx.lineTo(r.x - 34, r.y + r.h - 8);
    ctx.lineTo(r.x, r.y + r.h - 16);
    ctx.closePath();
    ctx.fillStyle = '#48573f';
    ctx.fill();
    ctx.strokeStyle = '#2c3828';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    if (!hasItem(s, 'ruler')) {
      drawItemIcon(ctx, 'ruler', RECTS['take-ruler'].x + 41, RECTS['take-ruler'].y + 52, 1.5);
      txt(ctx, 'RULER', RECTS['take-ruler'].x + 41, RECTS['take-ruler'].y + 104, 14, P.paper, 'center', 800);
    }
    if (!hasItem(s, 'crank')) {
      drawItemIcon(ctx, 'crank', RECTS['take-crank'].x + 41, RECTS['take-crank'].y + 52, 1.5);
      txt(ctx, 'CRANK', RECTS['take-crank'].x + 41, RECTS['take-crank'].y + 104, 14, P.paper, 'center', 800);
    }
    if (hasItem(s, 'ruler') && hasItem(s, 'crank')) {
      txt(ctx, 'empty', r.x + r.w / 2, r.y + 150, 15, 'rgba(244,237,217,0.6)', 'center', 600);
    }
  }
  // archive boxes under the cabinet
  for (const [y, label] of [[492, 'SURVEY A'], [548, 'TIDE LOGS']]) {
    fillRr(ctx, 158, y, 158, 52, 4, '#8a7350');
    strokeRr(ctx, 158, y, 158, 52, 4, '#5f4c30', 2);
    fillRr(ctx, 186, y + 14, 102, 24, 3, P.paper);
    txt(ctx, label, 237, y + 27, 14, P.ink, 'center', 800);
  }
}

function drawSump(ctx, s) {
  const r = RECTS.sump;
  fillRr(ctx, r.x, r.y + 18, r.w, r.h - 18, 8, '#0b2226');
  strokeRr(ctx, r.x, r.y + 18, r.w, r.h - 18, 8, '#5d6d66', 3);
  if (!s.keyRecovered) {
    const lift = s.keyAnimMs === null ? 0 : Math.min(1, s.keyAnimMs / 400);
    const ky = r.y + 52 - lift * 34;
    ctx.save();
    ctx.translate(r.x + 128, ky);
    ctx.rotate(-0.35);
    drawItemIcon(ctx, 'key', 0, 0, 1.35);
    ctx.restore();
    // glint
    const gx = r.x + 168;
    const gy = ky - 14;
    line(ctx, gx - 9, gy, gx + 9, gy, '#fff3cf', 2.5);
    line(ctx, gx, gy - 9, gx, gy + 9, '#fff3cf', 2.5);
  }
  for (let x = r.x + 16; x < r.x + r.w - 8; x += 24) {
    line(ctx, x, r.y + 22, x, r.y + r.h - 6, '#77837c', 7);
  }
  line(ctx, r.x + 4, r.y + 30, r.x + r.w - 4, r.y + 30, '#8b978f', 5);
}

function drawBoards(ctx, s) {
  chip(ctx, 594, 140, 'FLOOD-SURVEY BOARDS');
  for (const board of SURVEY_BOARDS) {
    shadow(ctx, board.x, BOARD_TOP, BOARD_W, BOARD_BOTTOM - BOARD_TOP);
    const g = ctx.createLinearGradient(board.x, BOARD_TOP, board.x + BOARD_W, BOARD_TOP);
    g.addColorStop(0, '#7d6242');
    g.addColorStop(0.5, '#96754e');
    g.addColorStop(1, '#6d5436');
    fillRr(ctx, board.x, BOARD_TOP, BOARD_W, BOARD_BOTTOM - BOARD_TOP, 5, g);
    strokeRr(ctx, board.x, BOARD_TOP, BOARD_W, BOARD_BOTTOM - BOARD_TOP, 5, '#4c3823', 2.5);
    ctx.strokeStyle = 'rgba(76,56,35,0.5)';
    ctx.lineWidth = 1.4;
    for (const dx of [22, 48, 76, 96]) {
      ctx.beginPath();
      ctx.moveTo(board.x + dx, BOARD_TOP + 44);
      ctx.bezierCurveTo(board.x + dx - 5, 280, board.x + dx + 5, 360, board.x + dx - 3, BOARD_BOTTOM - 8);
      ctx.stroke();
    }
    fillRr(ctx, board.x + 8, BOARD_TOP + 10, BOARD_W - 16, 28, 4, '#3d2f1e');
    txt(ctx, board.label, board.x + BOARD_W / 2, BOARD_TOP + 25, board.label.length > 6 ? 16 : 18, P.paper, 'center', 800);
    const by = boardBandY(board);
    fillRr(ctx, board.x - 3, by - 7, BOARD_W + 6, 14, 3, P.brass);
    fillRr(ctx, board.x - 3, by - 7, BOARD_W + 6, 5, 2, P.brassLight);
    circle(ctx, board.x + 10, by, 3.5, '#7a5c22');
    circle(ctx, board.x + BOARD_W - 10, by, 3.5, '#7a5c22');
    // damp stain under the band
    ctx.fillStyle = 'rgba(23,77,88,0.30)';
    ctx.fillRect(board.x + 4, by + 7, BOARD_W - 8, BOARD_BOTTOM - by - 12);
    if (s.rulerMounted) {
      chip(ctx, board.x + BOARD_W / 2, by - 30, `${board.heightCm} cm`, P.ok);
    }
  }
  // datum rail
  fillRr(ctx, 388, DATUM_Y - 4, 412, 8, 3, P.brass);
  fillRr(ctx, 388, DATUM_Y - 4, 412, 3, 2, P.brassLight);
  chip(ctx, 594, 464, 'DATUM RAIL');
  if (s.rulerMounted) {
    // reference ruler standing on the datum, 3 px per cm
    fillRr(ctx, 372, DATUM_Y - 246, 17, 246, 2, '#e3c878');
    strokeRr(ctx, 372, DATUM_Y - 246, 17, 246, 2, '#8a6d2f', 1.5);
    for (let cm = 0; cm <= 80; cm += 10) {
      const y = DATUM_Y - cm * 3;
      line(ctx, 372, y, cm % 20 === 0 ? 384 : 379, y, '#6b5320', 1.6);
      if (cm % 20 === 0) txt(ctx, String(cm), 366, y, 12, P.paper, 'right', 700, MONO);
    }
  }
}

function drawDesk(ctx, s) {
  // lamp glow first, behind the desk furniture
  const glow = ctx.createRadialGradient(590, 400, 30, 590, 400, 300);
  glow.addColorStop(0, 'rgba(255,214,150,0.30)');
  glow.addColorStop(1, 'rgba(255,214,150,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(300, 110, 580, 560);
  // desk body + top
  shadow(ctx, 356, 500, 436, 168);
  fillRr(ctx, 368, 528, 412, 140, 6, '#4c3a28');
  for (const dx of [384, 520, 656]) {
    strokeRr(ctx, dx, 544, 112, 48, 4, 'rgba(232,218,189,0.35)', 2);
    circle(ctx, dx + 56, 568, 5, P.brass);
    strokeRr(ctx, dx, 604, 112, 48, 4, 'rgba(232,218,189,0.35)', 2);
    circle(ctx, dx + 56, 628, 5, P.brass);
  }
  ctx.beginPath();
  ctx.moveTo(348, 532);
  ctx.lineTo(800, 532);
  ctx.lineTo(780, 490);
  ctx.lineTo(368, 490);
  ctx.closePath();
  ctx.fillStyle = '#6d5136';
  ctx.fill();
  ctx.strokeStyle = '#42311e';
  ctx.lineWidth = 2.5;
  ctx.stroke();
  // lamp
  fillRr(ctx, 398, 482, 52, 10, 4, '#2f3b36');
  line(ctx, 424, 482, 452, 414, '#2f3b36', 7);
  line(ctx, 452, 414, 492, 430, '#2f3b36', 7);
  ctx.beginPath();
  ctx.moveTo(468, 404);
  ctx.lineTo(522, 424);
  ctx.lineTo(500, 452);
  ctx.lineTo(458, 434);
  ctx.closePath();
  ctx.fillStyle = '#31594f';
  ctx.fill();
  ctx.strokeStyle = '#1e3a33';
  ctx.lineWidth = 2;
  ctx.stroke();
  circle(ctx, 492, 438, 9, '#ffe2a8');
  // ledger (open book)
  const lr = RECTS.ledger;
  fillRr(ctx, lr.x, lr.y + 6, lr.w, lr.h - 8, 4, '#7a3f36');
  fillRr(ctx, lr.x + 6, lr.y + 2, lr.w / 2 - 8, lr.h - 10, 3, P.paper);
  fillRr(ctx, lr.x + lr.w / 2 + 2, lr.y + 2, lr.w / 2 - 8, lr.h - 10, 3, '#dfcfae');
  ctx.strokeStyle = 'rgba(29,43,38,0.55)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 4; i += 1) {
    line(ctx, lr.x + 14, lr.y + 14 + i * 10, lr.x + lr.w / 2 - 12, lr.y + 14 + i * 10, 'rgba(29,43,38,0.55)', 1.6);
    line(ctx, lr.x + lr.w / 2 + 12, lr.y + 14 + i * 10, lr.x + lr.w - 14, lr.y + 14 + i * 10, 'rgba(29,43,38,0.55)', 1.6);
  }
  chip(ctx, lr.x + lr.w / 2, lr.y + lr.h + 16, 'LEDGER', P.brass);
  // red stamp on a paper
  const sr = RECTS.stamp;
  fillRr(ctx, sr.x + 2, sr.y + 26, sr.w - 4, 30, 2, P.paper);
  ctx.save();
  ctx.translate(sr.x + sr.w / 2, sr.y + 41);
  ctx.rotate(-0.1);
  txt(ctx, 'DUPLICATE', 0, 0, 12.5, P.red, 'center', 800, MONO);
  ctx.restore();
  fillRr(ctx, sr.x + 16, sr.y + 18, 40, 10, 3, '#5d4630');
  circle(ctx, sr.x + 36, sr.y + 12, 11, P.red);
  fillRr(ctx, sr.x + 30, sr.y + 14, 12, 8, 2, '#8d5540');
  void s;
}

function drawHatch(ctx, s) {
  const r = RECTS.hatch;
  // cool roof-edge light
  const glow = ctx.createRadialGradient(r.x + r.w / 2, r.y + 60, 20, r.x + r.w / 2, r.y + 60, 240);
  glow.addColorStop(0, 'rgba(150,220,225,0.22)');
  glow.addColorStop(1, 'rgba(150,220,225,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(r.x - 90, r.y - 10, r.w + 180, 300);
  shadow(ctx, r.x, r.y, r.w, r.h);
  fillRr(ctx, r.x, r.y, r.w, r.h, 8, '#42565c');
  strokeRr(ctx, r.x, r.y, r.w, r.h, 8, '#24363c', 3.5);
  if (s.hatchOpen) {
    const sky = ctx.createLinearGradient(0, r.y + 12, 0, r.y + r.h - 12);
    sky.addColorStop(0, '#ffe9b8');
    sky.addColorStop(1, '#f7b267');
    fillRr(ctx, r.x + 14, r.y + 14, r.w - 28, r.h - 28, 6, sky);
    // ladder rungs into the light
    for (let i = 0; i < 4; i += 1) {
      line(ctx, r.x + 96, r.y + 44 + i * 30, r.x + 176, r.y + 44 + i * 30, '#7a5c34', 7);
    }
    line(ctx, r.x + 96, r.y + 26, r.x + 96, r.y + r.h - 20, '#7a5c34', 7);
    line(ctx, r.x + 176, r.y + 26, r.x + 176, r.y + r.h - 20, '#7a5c34', 7);
    // swung-open panel above
    ctx.beginPath();
    ctx.moveTo(r.x + 14, r.y + 14);
    ctx.lineTo(r.x + 44, r.y - 14);
    ctx.lineTo(r.x + r.w - 44, r.y - 14);
    ctx.lineTo(r.x + r.w - 14, r.y + 14);
    ctx.closePath();
    ctx.fillStyle = '#5a7076';
    ctx.fill();
    ctx.strokeStyle = '#24363c';
    ctx.lineWidth = 2.5;
    ctx.stroke();
  } else {
    const g = ctx.createLinearGradient(r.x, r.y, r.x, r.y + r.h);
    g.addColorStop(0, '#7d9296');
    g.addColorStop(1, '#5a7076');
    fillRr(ctx, r.x + 14, r.y + 14, r.w - 28, r.h - 28, 6, g);
    strokeRr(ctx, r.x + 14, r.y + 14, r.w - 28, r.h - 28, 6, 'rgba(16,40,43,0.5)', 2);
    for (const dx of [40, r.w - 40]) {
      fillRr(ctx, r.x + dx - 14, r.y + 6, 28, 16, 3, '#33474e');
    }
    txt(ctx, 'ROOF EXIT', r.x + r.w / 2, r.y + 52, 27, P.paper, 'center', 800, SERIF);
    txt(ctx, 'up and out', r.x + r.w / 2, r.y + 80, 15, 'rgba(244,237,217,0.85)', 'center', 600);
  }
  // the bolt, cabled to the float tube
  const boltY = r.y + r.h - 34;
  const boltW = s.roofBoltOpen ? 92 : 208;
  fillRr(ctx, r.x + 26, boltY - 9, boltW, 18, 6, s.roofBoltOpen ? P.ok : P.brass);
  fillRr(ctx, r.x + 26, boltY - 9, boltW, 6, 3, 'rgba(255,255,255,0.35)');
  circle(ctx, r.x + 26 + boltW, boltY, 9, '#33474e');
  chip(ctx, r.x + r.w / 2, r.y - 2, '3 · ROOF EXIT', s.roofBoltOpen ? P.ok : P.brass);
  // cable: bolt -> down the right wall -> pulley -> tube top
  ctx.beginPath();
  ctx.moveTo(r.x + 26 + boltW, boltY);
  ctx.lineTo(1218, boltY);
  ctx.lineTo(1218, 470);
  ctx.lineTo(1064, 496);
  ctx.strokeStyle = s.roofBoltOpen ? P.ok : '#d8c9a3';
  ctx.lineWidth = 3.5;
  ctx.stroke();
  circle(ctx, 1218, 470, 10, '#33474e');
  circle(ctx, 1218, 470, 4, P.brassLight);
}

function drawLocker(ctx, s) {
  const r = RECTS.locker;
  shadow(ctx, r.x, r.y, r.w, r.h);
  const g = ctx.createLinearGradient(r.x, r.y, r.x + r.w, r.y);
  g.addColorStop(0, '#5d7484');
  g.addColorStop(0.55, '#49606f');
  g.addColorStop(1, '#38505e');
  fillRr(ctx, r.x, r.y, r.w, r.h, 8, g);
  strokeRr(ctx, r.x, r.y, r.w, r.h, 8, '#22363f', 3);
  chip(ctx, r.x + 128, r.y + 24, '2 · EMERGENCY FLOAT', s.floatLockerOpen ? P.ok : P.brass);
  if (!s.floatLockerOpen) {
    // glass door with the float silhouette inside
    fillRr(ctx, r.x + 22, r.y + 46, 168, 86, 6, 'rgba(16,40,48,0.75)');
    strokeRr(ctx, r.x + 22, r.y + 46, 168, 86, 6, 'rgba(240,213,152,0.5)', 2);
    ctx.save();
    ctx.globalAlpha = 0.85;
    drawItemIcon(ctx, 'float', r.x + 106, r.y + 96, 1.35);
    ctx.restore();
    txt(ctx, 'cork float inside', r.x + 106, r.y + 128, 13.5, 'rgba(244,237,217,0.85)', 'center', 600);
  } else {
    fillRr(ctx, r.x + 22, r.y + 46, 168, 86, 6, '#1c3038');
    ctx.beginPath();
    ctx.moveTo(r.x + 22, r.y + 46);
    ctx.lineTo(r.x - 16, r.y + 66);
    ctx.lineTo(r.x - 16, r.y + 152);
    ctx.lineTo(r.x + 22, r.y + 138);
    ctx.closePath();
    ctx.fillStyle = '#415c6b';
    ctx.fill();
    ctx.strokeStyle = '#22363f';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    if (!hasItem(s, 'float')) {
      drawItemIcon(ctx, 'float', r.x + 106, r.y + 92, 1.5);
      txt(ctx, 'TAKE FLOAT', r.x + 106, r.y + 130, 14, P.paper, 'center', 800);
    } else {
      txt(ctx, 'empty', r.x + 106, r.y + 92, 15, 'rgba(244,237,217,0.6)', 'center', 600);
    }
  }
  // mini keypad on the locker face
  const kx = r.x + 216;
  const ky = r.y + 42;
  fillRr(ctx, kx, ky, 104, 100, 7, '#16282e');
  strokeRr(ctx, kx, ky, 104, 100, 7, s.floatLockerOpen ? P.ok : P.brass, 2);
  fillRr(ctx, kx + 12, ky + 10, 80, 24, 4, s.keypadFlashMs > 0 ? '#8a5a1e' : '#0d1c20');
  txt(ctx, s.floatLockerOpen ? 'OPEN' : '· · ·', kx + 52, ky + 23, 16, s.floatLockerOpen ? P.ok : P.brassLight, 'center', 800, MONO);
  for (let row = 0; row < 4; row += 1) {
    for (let col = 0; col < 3; col += 1) {
      circle(ctx, kx + 26 + col * 26, ky + 50 + row * 13, 4.6, '#9fb8ab');
    }
  }
  // order plaque, two lines so it stays legible at thumbnail size
  fillRr(ctx, r.x + 22, r.y + r.h - 42, r.w - 44, 34, 4, P.paper);
  txt(ctx, 'JOHAR → TAWANG → KALIGAWE',
    r.x + r.w / 2, r.y + r.h - 31, 15, P.ink, 'center', 800, MONO);
  txt(ctx, 'ENTER TENS OF CM',
    r.x + r.w / 2, r.y + r.h - 15, 13, P.red, 'center', 800, MONO);
}

function drawPlate(ctx) {
  const r = RECTS.plate;
  shadow(ctx, r.x, r.y, r.w, r.h);
  fillRr(ctx, r.x, r.y, r.w, r.h, 6, P.paper);
  strokeRr(ctx, r.x, r.y, r.w, r.h, 6, '#8a7350', 2.5);
  txt(ctx, 'FLOAT', r.x + r.w / 2, r.y + 22, 16, P.ink, 'center', 800);
  txt(ctx, 'RING MUST', r.x + r.w / 2, r.y + 44, 14.5, P.ink, 'center', 800);
  txt(ctx, 'REST IN', r.x + r.w / 2, r.y + 64, 14.5, P.ink, 'center', 800);
  txt(ctx, 'COLLAR', r.x + r.w / 2, r.y + 84, 16, P.red, 'center', 800);
  // pictogram: tube, collar, ring
  strokeRr(ctx, r.x + 34, r.y + 100, 34, 48, 4, P.ink, 2.5);
  fillRr(ctx, r.x + 30, r.y + 112, 42, 9, 3, P.brass);
  ctx.beginPath();
  ctx.arc(r.x + 51, r.y + 116, 10, 0, Math.PI * 2);
  ctx.strokeStyle = P.red;
  ctx.lineWidth = 3.5;
  ctx.stroke();
}

function drawWater(ctx, s) {
  const y = waterY(s.waterCm);
  const g = ctx.createLinearGradient(0, y, 0, ROOM.y + ROOM.h);
  g.addColorStop(0, 'rgba(63,137,144,0.52)');
  g.addColorStop(1, 'rgba(23,77,88,0.72)');
  ctx.fillStyle = g;
  ctx.fillRect(ROOM.x + 2, y, ROOM.w - 4, ROOM.y + ROOM.h - y - 2);
  // surface line + ripples (phase from the state clock: exact in shot scenes)
  line(ctx, ROOM.x + 2, y, ROOM.x + ROOM.w - 2, y, 'rgba(190,235,235,0.9)', 3);
  ctx.strokeStyle = 'rgba(220,245,245,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i += 1) {
    const rx = 90 + i * 132 + Math.sin(s.clockMs / 900 + i * 1.7) * 14;
    const ry = y + 12 + (i % 3) * 16;
    if (ry > ROOM.y + ROOM.h - 12) continue;
    ctx.beginPath();
    ctx.ellipse(rx, ry, 30, 4.5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // lamp reflection streak
  const refl = ctx.createLinearGradient(0, y, 0, y + 90);
  refl.addColorStop(0, 'rgba(255,214,150,0.35)');
  refl.addColorStop(1, 'rgba(255,214,150,0)');
  ctx.fillStyle = refl;
  ctx.fillRect(560, y, 70, Math.min(90, ROOM.y + ROOM.h - y));
  chip(ctx, 356, y - 18, `water ${Math.round(s.waterCm)} cm`, '#3f8990');
}

function drawPump(ctx, s) {
  const r = RECTS.pump;
  shadow(ctx, r.x, r.y, r.w, r.h);
  const g = ctx.createLinearGradient(r.x, r.y, r.x + r.w, r.y);
  g.addColorStop(0, '#5d6d66');
  g.addColorStop(1, '#3f4f47');
  fillRr(ctx, r.x, r.y, r.w, r.h, 9, g);
  strokeRr(ctx, r.x, r.y, r.w, r.h, 9, '#26332c', 3);
  txt(ctx, 'PUMP', r.x + 134, r.y + 20, 16, P.paper, 'center', 800);
  // dial
  const cx = r.x + 62;
  const cy = r.y + 66;
  circle(ctx, cx, cy, 47, '#16282e');
  ctx.beginPath();
  ctx.arc(cx, cy, 47, 0, Math.PI * 2);
  ctx.strokeStyle = P.brass;
  ctx.lineWidth = 3;
  ctx.stroke();
  for (const stop of DIAL_STOPS_CM) {
    const a = Math.PI * 0.75 + (stop / 80) * Math.PI * 1.5;
    const x1 = cx + Math.cos(a) * 38;
    const y1 = cy + Math.sin(a) * 38;
    const x2 = cx + Math.cos(a) * 44;
    const y2 = cy + Math.sin(a) * 44;
    line(ctx, x1, y1, x2, y2, P.brassLight, 2.5);
    if (stop % 20 === 0) {
      txt(ctx, String(stop), cx + Math.cos(a) * 29, cy + Math.sin(a) * 29, 13, P.paper, 'center', 800, MONO);
    }
  }
  const na = Math.PI * 0.75 + (s.dialCm / 80) * Math.PI * 1.5;
  line(ctx, cx, cy, cx + Math.cos(na) * 36, cy + Math.sin(na) * 36, '#ff9d8a', 4.5);
  circle(ctx, cx, cy, 6, P.brassLight);
  txt(ctx, `${s.dialCm} cm`, cx, cy + 56, 15, P.brassLight, 'center', 800, MONO);
  // crank socket / installed crank
  const sx = r.x + 138;
  const sy = r.y + 62;
  circle(ctx, sx, sy, 19, '#22302a');
  ctx.beginPath();
  ctx.arc(sx, sy, 19, 0, Math.PI * 2);
  ctx.strokeStyle = s.crankInstalled ? P.ok : P.brass;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  if (s.crankInstalled) {
    const spin = s.pumpAnim ? s.clockMs / 90 : 0.8;
    const hx = sx + Math.cos(spin) * 26;
    const hy = sy + Math.sin(spin) * 26;
    line(ctx, sx, sy, hx, hy, '#aeb8b0', 6);
    circle(ctx, hx, hy, 7, P.rust);
  } else {
    txt(ctx, 'crank', sx, sy + 32, 12.5, 'rgba(244,237,217,0.8)', 'center', 700);
    txt(ctx, 'socket', sx, sy + 47, 12.5, 'rgba(244,237,217,0.8)', 'center', 700);
  }
  // pump button
  const b = RECTS['pump-button'];
  const ready = s.crankInstalled && s.floatInstalled && !s.pumpAnim;
  fillRr(ctx, b.x, b.y, b.w, b.h, 8, ready ? '#7a4a2e' : '#37473f');
  strokeRr(ctx, b.x, b.y, b.w, b.h, 8, ready ? P.brassLight : 'rgba(198,154,75,0.6)', 2);
  txt(ctx, s.pumpAnim ? 'PUMPING…' : 'PUMP TO LEVEL', b.x + b.w / 2, b.y + b.h / 2 + 1, 15.5, P.text, 'center', 800);
}

function drawTube(ctx, s) {
  const r = RECTS.tube;
  const cx = r.x + r.w / 2;
  // glass
  fillRr(ctx, r.x, r.y, r.w, r.h, 12, 'rgba(190,225,228,0.16)');
  // water column inside
  const y = waterY(s.waterCm);
  ctx.fillStyle = 'rgba(63,137,144,0.75)';
  ctx.fillRect(r.x + 4, Math.max(y, r.y + 4), r.w - 8, r.y + r.h - Math.max(y, r.y + 4) - 4);
  // scale: numbers at 0/20/40/80; the collar sits unlabelled between 40 and 80
  for (const cm of [0, 20, 40, 80]) {
    const sy = waterY(cm);
    line(ctx, r.x + r.w - 16, sy, r.x + r.w - 4, sy, P.paper, 2.5);
    txt(ctx, String(cm), r.x + 7, sy, 13, P.paper, 'left', 800, MONO);
  }
  for (const cm of [10, 30, 50, 70]) {
    line(ctx, r.x + r.w - 11, waterY(cm), r.x + r.w - 4, waterY(cm), 'rgba(244,237,217,0.6)', 1.8);
  }
  // brass release collar
  const collarY = waterY(RELEASE_CM);
  fillRr(ctx, r.x - 7, collarY - 11, r.w + 14, 22, 6, s.roofBoltOpen ? P.ok : P.brass);
  fillRr(ctx, r.x - 7, collarY - 11, r.w + 14, 7, 3, 'rgba(255,255,255,0.4)');
  txt(ctx, 'COLLAR', cx, collarY - 26, 12.5, P.brassLight, 'center', 800);
  // float riding the level, ring at the waterline
  if (s.floatInstalled) {
    ctx.beginPath();
    ctx.ellipse(cx, y + 12, 26, 13, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#c99e63';
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx, y + 7, 26, 11, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#e0b978';
    ctx.fill();
    ctx.beginPath();
    ctx.arc(cx, y - 6, 13, 0, Math.PI * 2);
    ctx.strokeStyle = s.roofBoltOpen ? P.ok : '#e8eef2';
    ctx.lineWidth = 5.5;
    ctx.stroke();
  } else {
    txt(ctx, 'EMPTY', cx, r.y + 122, 14, 'rgba(244,237,217,0.75)', 'center', 800);
  }
  strokeRr(ctx, r.x, r.y, r.w, r.h, 12, 'rgba(220,240,242,0.85)', 3);
  fillRr(ctx, r.x - 4, r.y - 8, r.w + 8, 14, 5, '#33474e');
  fillRr(ctx, r.x - 4, r.y + r.h - 6, r.w + 8, 14, 5, '#33474e');
}

function drawRoom(ctx, s) {
  drawWallAndFloor(ctx);
  drawPlaque(ctx);
  drawCabinet(ctx, s);
  drawWandOnWall(ctx, s);
  drawBoards(ctx, s);
  drawDesk(ctx, s);
  drawHatch(ctx, s);
  drawLocker(ctx, s);
  drawWater(ctx, s);
  drawSump(ctx, s);
  // foreground machinery, seated in the water with a translucent wash
  drawPump(ctx, s);
  drawTube(ctx, s);
  drawPlate(ctx);
  const y = waterY(s.waterCm);
  ctx.fillStyle = 'rgba(63,137,144,0.30)';
  for (const r of [RECTS.pump, RECTS.plate]) {
    if (y < r.y + r.h) ctx.fillRect(r.x, Math.max(y, r.y), r.w, r.y + r.h - Math.max(y, r.y));
  }
  chip(ctx, RECTS.sump.x + RECTS.sump.w / 2, RECTS.sump.y + 2, 'SUMP');
  // vignette
  const v = ctx.createRadialGradient(640, 400, 420, 640, 400, 860);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(4,16,18,0.42)');
  ctx.fillStyle = v;
  ctx.fillRect(ROOM.x, ROOM.y, ROOM.w, ROOM.h);
}

// --- panels -------------------------------------------------------------------
function panelBase(ctx, p, title) {
  ctx.fillStyle = 'rgba(5,18,20,0.45)';
  ctx.fillRect(ROOM.x, ROOM.y, ROOM.w, ROOM.h);
  shadow(ctx, p.x, p.y, p.w, p.h);
  fillRr(ctx, p.x, p.y, p.w, p.h, 14, '#173b42');
  strokeRr(ctx, p.x, p.y, p.w, p.h, 14, P.brass, 2.5);
  txt(ctx, title, p.x + 28, p.y + 34, 23, P.text, 'left', 800, SERIF);
  const close = { x: p.x + p.w - 48, y: p.y + 10, w: 38, h: 38 };
  fillRr(ctx, close.x, close.y, close.w, close.h, 8, '#1e454e');
  strokeRr(ctx, close.x, close.y, close.w, close.h, 8, P.brass, 1.5);
  txt(ctx, '✕', close.x + 19, close.y + 20, 17, P.text, 'center', 800);
}

function drawKeypadPanel(ctx, s) {
  const p = PANELS.keypad;
  panelBase(ctx, p, '2 · Emergency float locker');
  txt(ctx, 'JOHAR → TAWANG → KALIGAWE', p.x + p.w / 2, p.y + 78, 19, P.brassLight, 'center', 800, MONO);
  txt(ctx, 'ENTER TENS OF CENTIMETRES', p.x + p.w / 2, p.y + 104, 15, '#b9cdc2', 'center', 700, MONO);
  // display
  const flash = s.keypadFlashMs > 0;
  fillRr(ctx, p.x + 112, p.y + 124, 180, 54, 9, flash ? '#8a5a1e' : '#0d1c20');
  strokeRr(ctx, p.x + 112, p.y + 124, 180, 54, 9, flash ? '#ffb35c' : P.brass, 2.5);
  const shown = (s.keypadBuffer + '···').slice(0, 3).split('').join(' ');
  txt(ctx, shown, p.x + p.w / 2, p.y + 152, 34, P.brassLight, 'center', 800, MONO);
  KEYPAD_KEYS.forEach((key, i) => {
    const r = keypadKeyRect(i);
    const isEnter = key === 'enter';
    fillRr(ctx, r.x, r.y, r.w, r.h, 9, isEnter ? '#7a4a2e' : '#1e454e');
    strokeRr(ctx, r.x, r.y, r.w, r.h, 9, isEnter ? P.brassLight : 'rgba(198,154,75,0.7)', 1.8);
    txt(ctx, key === 'clear' ? 'CLEAR' : isEnter ? 'ENTER' : key,
      r.x + r.w / 2, r.y + r.h / 2 + 1, key.length > 1 ? 16 : 24, P.text, 'center', 800, MONO);
  });
}

function drawHintPanel(ctx, s) {
  const p = PANELS.hint;
  panelBase(ctx, p, `Hint — Lock ${s.hintLock || ''}`);
  const text = s.hintLock && s.hintIndex !== null ? HINTS[s.hintLock][s.hintIndex] : '';
  wrap(ctx, text, p.x + 36, p.y + 92, p.w - 72, 23, P.text, 32, 600);
  txt(ctx, `Hint ${s.hintIndex + 1} of 3 · new hint = −75 pts`,
    p.x + 36, p.y + p.h - 37, 14.5, '#9fb8ab', 'left', 600);
  const rects = panelButtonRects();
  const next = rects['hint-next'];
  const close = rects['hint-close'];
  fillRr(ctx, next.x, next.y, next.w, next.h, 9, '#7a4a2e');
  strokeRr(ctx, next.x, next.y, next.w, next.h, 9, P.brassLight, 2);
  txt(ctx, 'NEXT HINT', next.x + next.w / 2, next.y + next.h / 2 + 1, 16, P.text, 'center', 800);
  fillRr(ctx, close.x, close.y, close.w, close.h, 9, '#1e454e');
  strokeRr(ctx, close.x, close.y, close.w, close.h, 9, P.brass, 1.5);
  txt(ctx, 'CLOSE', close.x + close.w / 2, close.y + close.h / 2 + 1, 15, P.text, 'center', 800);
}

function drawBoardsInset(ctx) {
  const p = PANELS['inspect-boards'];
  panelBase(ctx, p, 'Survey boards — measured from the datum');
  const baseline = p.y + 248;
  const scale = 2.2;
  // ruler scale
  for (let cm = 0; cm <= 80; cm += 20) {
    const y = baseline - cm * scale;
    line(ctx, p.x + 52, y, p.x + 66, y, P.paper, 2);
    txt(ctx, String(cm), p.x + 46, y, 13, P.paper, 'right', 700, MONO);
  }
  txt(ctx, 'cm', p.x + 52, baseline - 80 * scale - 16, 13, '#9fb8ab', 'center', 700, MONO);
  SURVEY_BOARDS.forEach((board, i) => {
    const x = p.x + 96 + i * 140;
    const w = 112;
    const top = p.y + 56;
    const g = ctx.createLinearGradient(x, top, x + w, top);
    g.addColorStop(0, '#7d6242');
    g.addColorStop(1, '#6d5436');
    fillRr(ctx, x, top, w, baseline - top + 14, 5, g);
    strokeRr(ctx, x, top, w, baseline - top + 14, 5, '#4c3823', 2.5);
    txt(ctx, board.label, x + w / 2, top + 20, board.label.length > 6 ? 16 : 18, P.paper, 'center', 800);
    const by = baseline - board.heightCm * scale;
    fillRr(ctx, x - 3, by - 7, w + 6, 14, 3, P.brass);
    fillRr(ctx, x - 3, by - 7, w + 6, 5, 2, P.brassLight);
    chip(ctx, x + w / 2, board.heightCm >= 60 ? by + 34 : by - 32, `${board.heightCm} cm`, P.ok);
    if (i < 2) txt(ctx, '→', x + w + 14, baseline - 60, 24, P.brassLight, 'center', 800);
  });
  fillRr(ctx, p.x + 66, baseline - 3, p.w - 110, 7, 3, P.brass);
  txt(ctx, 'One datum rail, three brass bands — their tens, in this order.',
    p.x + p.w / 2, p.y + p.h - 24, 15.5, '#b9cdc2', 'center', 600);
}

const INSPECT_TEXT = {
  'inspect-plaque': {
    title: 'Site plaque',
    body: 'KOTA LAMA TIDE SURVEY ARCHIVE, SEMARANG. A fictional flood-survey office in the old town, where the water outside has been measured, board by board, for longer than anyone here can remember. Tonight it is coming inside.',
  },
  'inspect-ledger': {
    title: 'Desk ledger',
    body: '“Survey boards retain their original datum. Keep the reference ruler in the tool cabinet.” Below, in a different hand: “If the tube is empty, the roof stays shut. That is the design, not a fault.”',
  },
  'inspect-plate': {
    title: 'Instruction plate',
    body: 'FLOAT RING MUST REST IN COLLAR. The diagram shows the cork float settled with its steel ring inside the brass collar — not passing through, resting. Only then does the cable pull the roof bolt.',
  },
};

function drawInspectPanel(ctx, s) {
  const info = INSPECT_TEXT[s.panel];
  if (!info) return;
  const p = PANELS.inspect;
  panelBase(ctx, p, info.title);
  wrap(ctx, info.body, p.x + 36, p.y + 96, p.w - 72, 20, P.text, 30, 500);
}

function drawBadgeIcon(ctx, id, cx, cy, earned) {
  const col = earned ? P.brassLight : 'rgba(159,184,171,0.55)';
  circle(ctx, cx, cy, 27, earned ? '#5c4a24' : 'rgba(16,40,43,0.7)');
  ctx.beginPath();
  ctx.arc(cx, cy, 27, 0, Math.PI * 2);
  ctx.strokeStyle = col;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  ctx.strokeStyle = col;
  ctx.fillStyle = col;
  ctx.lineWidth = 3.5;
  ctx.lineCap = 'round';
  if (id === 'inside-eight') {
    ctx.beginPath();
    ctx.arc(cx, cy, 14, 0, Math.PI * 2);
    ctx.stroke();
    line(ctx, cx, cy, cx, cy - 10, col, 3.5);
    line(ctx, cx, cy, cx + 8, cy + 4, col, 3.5);
  } else if (id === 'no-help') {
    ctx.beginPath();
    ctx.ellipse(cx, cy, 16, 10, 0, 0, Math.PI * 2);
    ctx.stroke();
    line(ctx, cx - 14, cy + 12, cx + 14, cy - 12, col, 3.5);
  } else if (id === 'first-reading') {
    ctx.beginPath();
    ctx.arc(cx, cy, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy, 7, 0, Math.PI * 2);
    ctx.stroke();
    circle(ctx, cx, cy, 2.6, col);
  } else if (id === 'against-current') {
    ctx.beginPath();
    for (let i = 0; i <= 24; i += 1) {
      const x = cx - 16 + (i / 24) * 32;
      const y = cy + Math.sin(i / 3.8) * 7;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
    line(ctx, cx, cy - 16, cx, cy - 4, col, 3.5);
    line(ctx, cx - 6, cy - 10, cx, cy - 17, col, 3.5);
    line(ctx, cx + 6, cy - 10, cx, cy - 17, col, 3.5);
  } else {
    // archivist: open book
    ctx.beginPath();
    ctx.moveTo(cx, cy - 12);
    ctx.quadraticCurveTo(cx - 14, cy - 18, cx - 16, cy - 14);
    ctx.lineTo(cx - 16, cy + 12);
    ctx.quadraticCurveTo(cx - 7, cy + 7, cx, cy + 12);
    ctx.quadraticCurveTo(cx + 7, cy + 7, cx + 16, cy + 12);
    ctx.lineTo(cx + 16, cy - 14);
    ctx.quadraticCurveTo(cx + 14, cy - 18, cx, cy - 12);
    ctx.stroke();
    line(ctx, cx, cy - 12, cx, cy + 12, col, 3);
  }
}

function drawWinPanel(ctx, s, ui) {
  const p = PANELS.win;
  panelBase(ctx, p, 'ESCAPED');
  txt(ctx, 'The flood was the key all along.', p.x + 28, p.y + 72, 18, P.brassLight, 'left', 600);
  const stats = [
    ['Time', fmtClock(s.finalTimeMs || 0)],
    ['Score', String(s.finalScore)],
    ['Hints used', String(s.revealedHints.length)],
    ['Wrong codes', String(s.wrongKeypadSubmissions)],
    ['Pump settings', String(s.completedPumpOperations)],
  ];
  stats.forEach(([label, value], i) => {
    const x = p.x + 36 + i * 98;
    txt(ctx, value, x, p.y + 118, 25, P.text, 'left', 800, MONO);
    txt(ctx, label, x, p.y + 144, 13, '#9fb8ab', 'left', 700);
  });
  txt(ctx, 'BADGES', p.x + 36, p.y + 182, 14, '#9fb8ab', 'left', 800);
  s.finalBadges.forEach((badge, i) => {
    const cx = p.x + 66 + i * 100;
    drawBadgeIcon(ctx, badge.id, cx, p.y + 224, badge.earned);
    const words = badge.name.split(' ');
    if (words.length > 2) {
      txt(ctx, words.slice(0, -1).join(' '), cx, p.y + 268, 13.5, badge.earned ? P.text : 'rgba(159,184,171,0.7)', 'center', 700);
      txt(ctx, words[words.length - 1], cx, p.y + 286, 13.5, badge.earned ? P.text : 'rgba(159,184,171,0.7)', 'center', 700);
    } else {
      txt(ctx, badge.name, cx, p.y + 276, 13.5, badge.earned ? P.text : 'rgba(159,184,171,0.7)', 'center', 700);
    }
    if (badge.earned) txt(ctx, '✓', cx + 24, p.y + 202, 17, P.ok, 'center', 800);
  });
  if (ui.bestScore !== null && ui.bestScore !== undefined) {
    txt(ctx, `Best score on this browser: ${ui.bestScore}`, p.x + 36, p.y + p.h - 88, 14.5, '#9fb8ab', 'left', 600);
  }
  const rects = panelButtonRects();
  const again = rects['play-again'];
  const reset = rects['reset-best'];
  fillRr(ctx, again.x, again.y, again.w, again.h, 10, '#7a4a2e');
  strokeRr(ctx, again.x, again.y, again.w, again.h, 10, P.brassLight, 2.5);
  txt(ctx, 'PLAY AGAIN', again.x + again.w / 2, again.y + again.h / 2 + 1, 19, P.text, 'center', 800);
  fillRr(ctx, reset.x, reset.y, reset.w, reset.h, 10, '#1e454e');
  strokeRr(ctx, reset.x, reset.y, reset.w, reset.h, 10, P.brass, 1.5);
  txt(ctx, 'RESET BEST', reset.x + reset.w / 2, reset.y + reset.h / 2 + 1, 15, P.text, 'center', 800);
}

function resolveHoverRect(id) {
  if (!id) return null;
  if (RECTS[id]) return RECTS[id];
  if (id.startsWith('slot-')) return slotRect(Number(id.slice(5)));
  if (id.startsWith('key-')) {
    const idx = KEYPAD_KEYS.indexOf(id.slice(4));
    return idx >= 0 ? keypadKeyRect(idx) : null;
  }
  return panelButtonRects()[id] || null;
}

export function drawScene(ctx, s, ui) {
  const view = ui || {};
  ctx.fillStyle = '#0d1f22';
  ctx.fillRect(0, 0, STAGE.w, STAGE.h);
  drawRoom(ctx, s);
  drawHeader(ctx, s);
  drawMessage(ctx, s, view);
  drawInventory(ctx, s);
  if (s.panel === 'keypad') drawKeypadPanel(ctx, s);
  else if (s.panel === 'hint') drawHintPanel(ctx, s);
  else if (s.panel === 'inspect-boards') drawBoardsInset(ctx);
  else if (s.panel) drawInspectPanel(ctx, s);
  if (s.phase === 'won') drawWinPanel(ctx, s, view);
  if (s.paused && s.phase === 'playing') {
    ctx.fillStyle = 'rgba(5,18,20,0.55)';
    ctx.fillRect(ROOM.x, ROOM.y, ROOM.w, ROOM.h);
    txt(ctx, 'PAUSED', 640, 372, 54, P.text, 'center', 800, SERIF);
    txt(ctx, 'Press P or RESUME to keep escaping', 640, 416, 19, '#b9cdc2', 'center', 600);
  }
  const hover = resolveHoverRect(view.hoverId);
  if (hover && !s.paused) {
    strokeRr(ctx, hover.x - 3, hover.y - 3, hover.w + 6, hover.h + 6, 10, 'rgba(240,213,152,0.9)', 3);
  }
}
