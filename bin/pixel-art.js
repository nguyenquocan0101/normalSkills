"use strict";
/**
 * The installer's banner as terminal cells: the normalSkills title with the agent marks travelling
 * round it, drawn straight onto the terminal's own background.
 *
 * The artwork lives in banner-art.js as sprites measured in braille dots, 2 x 4 to a terminal
 * cell, so shapes come out far finer than one block per character. The marks are small renderings of
 * other projects' logos, shown as decoration; each belongs to its owner.
 */
const ART = require("./banner-art");

const { sx: SX, sy: SY } = ART;
const rgb = (hex) => parseInt(hex, 16);
const EMPTY = -1;
const INK = -2; // drawn in the terminal's own foreground, so it reads on dark and light themes
const GOLD = rgb("b8811f");
const ROWS = 22; // height of the picture in terminal rows
const FULL_COLS = 111; // the width the artwork was drawn for; a wider terminal gets no bigger card
const MIN_COLS = ART.titleNarrow.w / SX + 2;
const LAUREL_COLS = 104; // narrower than this, the marks would run into the laurels

const KEYS = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
/** Sprite -> rows of colours, EMPTY or INK. */
const decode = (s) => s.rows.map((row) => [...row].map((ch) => (ch === "." ? EMPTY : ch === "#" ? INK : rgb(s.pal[KEYS.indexOf(ch)]))));
const TITLE = decode(ART.title), TITLE_NARROW = decode(ART.titleNarrow);
const SPARK = [[EMPTY, GOLD, EMPTY], [GOLD, GOLD, GOLD], [EMPTY, GOLD, EMPTY]]; // the "+" between two marks
const MARKS = ART.marks.map(decode);

/**
 * Draw a sprite onto the canvas. A `solid` sprite also wipes each of its rows from its first
 * pixel to its last, so nothing behind it shows through the gaps inside it.
 */
function stamp(canvas, sprite, x, y, solid) {
  for (let dy = 0; dy < sprite.length; dy++) {
    const row = canvas[y + dy], src = sprite[dy];
    if (!row) continue;
    const first = src.findIndex((px) => px !== EMPTY);
    let last = src.length - 1;
    while (last >= 0 && src[last] === EMPTY) last--;
    for (let dx = 0; dx < src.length; dx++) {
      const wipe = solid && first >= 0 && dx >= first && dx <= last;
      if ((src[dx] !== EMPTY || wipe) && x + dx >= 0 && x + dx < row.length) row[x + dx] = src[dx];
    }
  }
}

/**
 * The track the marks follow, as points evenly spaced along it: an oval a little squarer than an
 * ellipse, inset from the card's edge as in the artwork. Distances are measured in column
 * widths, a row counting for two, so the marks keep an even pace all the way round.
 */
function track(cols) {
  const rx = cols / 2 - 5.5, ry = ROWS / 2 - 2.5;
  const raw = [];
  for (let i = 0; i <= 2048; i++) {
    const a = (i / 2048) * 2 * Math.PI - Math.PI / 2;
    const c = Math.cos(a), s = Math.sin(a);
    raw.push([rx * Math.sign(c) * Math.pow(Math.abs(c), 0.6), ry * Math.sign(s) * Math.pow(Math.abs(s), 0.6)]);
  }
  const dist = [0];
  for (let i = 1; i < raw.length; i++) dist.push(dist[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], 2 * (raw[i][1] - raw[i - 1][1])));
  const total = dist[dist.length - 1];
  /** Position (in columns and rows from the card's centre) a fraction `f` of the way round. */
  return (f) => {
    const want = (((f % 1) + 1) % 1) * total;
    let lo = 0, hi = dist.length - 1;
    while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (dist[mid] <= want) lo = mid; else hi = mid; }
    const t = (want - dist[lo]) / (dist[hi] - dist[lo] || 1);
    return [raw[lo][0] + (raw[hi][0] - raw[lo][0]) * t, raw[lo][1] + (raw[hi][1] - raw[lo][1]) * t];
  };
}

/**
 * One frame, as a canvas of sub-pixel colours: `turn` is how far round the track the marks have
 * travelled, in whole turns. On a narrow card the marks slide behind the ends of the title.
 */
function scene(cols, turn) {
  const w = cols * SX, h = ROWS * SY;
  const canvas = Array.from({ length: h }, () => Array(w).fill(EMPTY));
  const at = track(cols);
  const place = (sprite, f) => {
    const [x, y] = at(f);
    stamp(canvas, sprite, Math.round((cols / 2 + x) * SX - sprite[0].length / 2), Math.round((ROWS / 2 + y) * SY - sprite.length / 2));
  };
  const n = MARKS.length;
  if (cols >= 96) MARKS.forEach((_, i) => place(SPARK, turn + (i + 0.5) / n));
  MARKS.forEach((m, i) => place(m, turn + i / n));

  const title = cols >= LAUREL_COLS ? TITLE : TITLE_NARROW;
  const x = Math.round((w - title[0].length) / 2), y = Math.round((h - title.length) / 2 / SY) * SY;
  stamp(canvas, title, x, y, true); // the title hides what passes behind it
  return canvas;
}

// ---------------------------------------------------------------- rendering

// Braille dots, row by row: a cell holds 2 x 4 of them.
const DOTS = [[0x01, 0x08], [0x02, 0x10], [0x04, 0x20], [0x40, 0x80]];

/** Canvas -> rows of { ch, fg }: each cell's dots, in the commonest of their colours. */
function cells(canvas) {
  const rows = [];
  for (let y = 0; y < canvas.length; y += SY) {
    const row = [];
    for (let x = 0; x < canvas[0].length; x += SX) {
      let bits = 0;
      const count = new Map();
      for (let dy = 0; dy < SY; dy++) for (let dx = 0; dx < SX; dx++) {
        const v = canvas[y + dy][x + dx];
        if (v === EMPTY) continue;
        bits |= DOTS[dy][dx];
        count.set(v, (count.get(v) || 0) + 1);
      }
      const fg = bits ? [...count].sort((p, q) => q[1] - p[1])[0][0] : null;
      row.push({ ch: bits ? String.fromCharCode(0x2800 + bits) : " ", fg });
    }
    rows.push(row);
  }
  return rows;
}

// The 6 x 6 x 6 cube of the 256-colour palette, for terminals without 24-bit colour.
const cube = (v) => (v < 48 ? 0 : v < 115 ? 1 : Math.min(5, ((v - 35) / 40) | 0));
function sgr(colour, depth) {
  const r = colour >> 16, g = (colour >> 8) & 255, b = colour & 255;
  return depth >= 24 ? `38;2;${r};${g};${b}` : `38;5;${16 + 36 * cube(r) + 6 * cube(g) + cube(b)}`;
}

/** One row of cells as a string; neighbours with the same colours share one escape sequence. */
function paint(row, depth) {
  let s = "", open = "";
  for (const cell of row) {
    const style = cell.ch === " " || cell.fg === INK ? "" : sgr(cell.fg, depth);
    if (style !== open) { s += `\x1b[0${style ? ";" + style : ""}m`; open = style; }
    s += cell.ch;
  }
  return open ? s + "\x1b[0m" : s;
}

module.exports = { MIN_COLS, FULL_COLS, INK, GOLD, scene, cells, paint };
