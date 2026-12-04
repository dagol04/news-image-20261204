// news-image-20261204 — "The World in One Day"
// Draws a one-page newspaper front page summing up Friday 4 December 2026
// in six story panels, entirely in code: hand-rolled PNG encoder + 5x7
// bitmap font. Node stdlib only (fs, path, zlib). No network, no clock,
// no randomness — the same bytes every run.
//
// Run:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Writes: <output dir>/entry.png  (1024 x 1024, <= 1 MiB)

import * as fs from "node:fs";
import * as path from "node:path";
import * as zlib from "node:zlib";

// ------------------------------------------------------------------
// 5x7 bitmap font. Each glyph is 7 rows of 5 bits ("#" = ink).
// Uppercase letters, digits and common punctuation only; all copy is
// written in capitals so every character on the page is one of these.
// ------------------------------------------------------------------
const FONT = {
  " ": [".....", ".....", ".....", ".....", ".....", ".....", "....."],
  A: ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
  B: ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
  C: ["01110", "10001", "10000", "10000", "10000", "10001", "01110"],
  D: ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
  E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
  F: ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
  G: ["01110", "10001", "10000", "10111", "10001", "10001", "01111"],
  H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
  I: ["01110", "00100", "00100", "00100", "00100", "00100", "01110"],
  J: ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
  K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
  L: ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
  M: ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
  N: ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
  O: ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  P: ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
  Q: ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
  R: ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
  S: ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
  T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
  U: ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
  V: ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
  W: ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
  X: ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
  Y: ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
  Z: ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
  "0": ["01110", "10001", "10011", "10101", "11001", "10001", "01110"],
  "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
  "3": ["11111", "00010", "00100", "00010", "00001", "10001", "01110"],
  "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
  "6": ["00110", "01000", "10000", "11110", "10001", "10001", "01110"],
  "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
  "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  "9": ["01110", "10001", "10001", "01111", "00001", "00010", "01100"],
  ".": [".....", ".....", ".....", ".....", ".....", ".##..", ".##.."],
  ",": [".....", ".....", ".....", ".....", ".##..", ".#...", "#...."],
  ":": [".....", ".##..", ".##..", ".....", ".##..", ".##..", "....."],
  ";": [".....", ".##..", ".##..", ".....", ".##..", ".#...", "#...."],
  "!": ["..#..", "..#..", "..#..", "..#..", "..#..", ".....", "..#.."],
  "?": [".###.", "#...#", "....#", "...#.", "..#..", ".....", "..#.."],
  "'": [".##..", ".##..", ".#...", ".....", ".....", ".....", "....."],
  '"': [".#.#.", ".#.#.", ".#.#.", ".....", ".....", ".....", "....."],
  "-": [".....", ".....", ".....", ".###.", ".....", ".....", "....."],
  "/": ["....#", "...#.", "...#.", "..#..", ".#...", ".#...", "#...."],
  "(": ["...#.", "..#..", ".#...", ".#...", ".#...", "..#..", "...#."],
  ")": [".#...", "..#..", "...#.", "...#.", "...#.", "..#..", ".#..."],
  "&": [".##..", "#..#.", "#.#..", ".#...", "#.#.#", "#..#.", ".##.#"],
  "%": ["##..#", "##.#.", "....#", "...#.", "..#..", ".#..#", "#..##"],
  "+": [".....", "..#..", "..#..", "#####", "..#..", "..#..", "....."],
  "=": [".....", ".....", "#####", ".....", "#####", ".....", "....."],
  $: ["..#..", ".####", "#.#..", ".###.", "..#.#", "####.", "..#.."],
  "*": [".....", "#.#.#", ".###.", "#####", ".###.", "#.#.#", "....."],
  "#": [".#.#.", ".#.#.", "#####", ".#.#.", "#####", ".#.#.", ".#.#."],
  "•": [".....", ".....", ".###.", ".###.", ".....", ".....", "....."],
};

// ------------------------------------------------------------------
// Canvas: an RGB pixel buffer with simple drawing helpers.
// ------------------------------------------------------------------
const W = 1024;
const H = 1024;

class Canvas {
  constructor() {
    this.pixels = new Uint8Array(W * H * 3);
  }
  set(x, y, c) {
    if (x < 0 || y < 0 || x >= W || y >= H) return;
    const i = (y * W + x) * 3;
    this.pixels[i] = c[0];
    this.pixels[i + 1] = c[1];
    this.pixels[i + 2] = c[2];
  }
  rect(x, y, w, h, c) {
    for (let j = y; j < y + h; j++)
      for (let i = x; i < x + w; i++) this.set(i, j, c);
  }
  // Bresenham line.
  line(x0, y0, x1, y1, c) {
    const dx = Math.abs(x1 - x0);
    const dy = -Math.abs(y1 - y0);
    const sx = x0 < x1 ? 1 : -1;
    const sy = y0 < y1 ? 1 : -1;
    let err = dx + dy;
    let x = x0;
    let y = y0;
    for (;;) {
      this.set(x, y, c);
      if (x === x1 && y === y1) break;
      const e2 = 2 * err;
      if (e2 >= dy) {
        err += dy;
        x += sx;
      }
      if (e2 <= dx) {
        err += dx;
        y += sy;
      }
    }
  }
  thickLine(x0, y0, x1, y1, t, c) {
    for (let a = 0; a < t; a++)
      for (let b = 0; b < t; b++) this.line(x0 + a, y0 + b, x1 + a, y1 + b, c);
  }
  circle(cx, cy, r, c, fill) {
    for (let y = -r; y <= r; y++)
      for (let x = -r; x <= r; x++) {
        const d = Math.sqrt(x * x + y * y);
        if (fill ? d <= r : d > r - 1.5 && d <= r) this.set(cx + x, cy + y, c);
      }
  }
  // Filled triangle (scanline).
  triangle(x0, y0, x1, y1, x2, y2, c) {
    const minY = Math.min(y0, y1, y2);
    const maxY = Math.max(y0, y1, y2);
    for (let y = minY; y <= maxY; y++) {
      const xs = [];
      for (const [ax, ay, bx, by] of [
        [x0, y0, x1, y1],
        [x1, y1, x2, y2],
        [x2, y2, x0, y0],
      ]) {
        if ((ay <= y && by > y) || (by <= y && ay > y)) {
          xs.push(ax + ((y - ay) * (bx - ax)) / (by - ay));
        }
      }
      if (xs.length >= 2) {
        const lo = Math.ceil(Math.min(...xs));
        const hi = Math.floor(Math.max(...xs));
        for (let x = lo; x <= hi; x++) this.set(x, y, c);
      }
    }
  }
  // --- text ---
  textWidth(s, scale) {
    return s.length * 6 * scale - scale;
  }
  drawText(x, y, s, scale, c, bold) {
    s = s.toUpperCase(); // the font holds capitals only
    let cx = x;
    for (const ch of s) {
      const g = FONT[ch] || FONT["?"];
      for (let row = 0; row < 7; row++)
        for (let col = 0; col < 5; col++)
          if (g[row][col] === "1" || g[row][col] === "#") {
            this.rect(
              cx + col * scale,
              y + row * scale,
              scale,
              scale,
              c
            );
            if (bold)
              this.rect(
                cx + col * scale + 1,
                y + row * scale,
                scale,
                scale,
                c
              );
          }
      cx += 6 * scale;
    }
    return cx;
  }
  // Word-wrap a paragraph to a max width; returns lines.
  wrap(s, scale, maxW) {
    const words = s.split(" ");
    const lines = [];
    let cur = "";
    for (const w of words) {
      const trial = cur ? cur + " " + w : w;
      if (this.textWidth(trial, scale) <= maxW) {
        cur = trial;
      } else {
        if (cur) lines.push(cur);
        cur = w;
      }
    }
    if (cur) lines.push(cur);
    return lines;
  }
  drawPara(x, y, s, scale, maxW, lineH, c) {
    const lines = this.wrap(s, scale, maxW);
    for (let i = 0; i < lines.length; i++)
      this.drawText(x, y + i * lineH, lines[i], scale, c, false);
    return lines.length;
  }
  centerText(y, s, scale, c, bold) {
    const w = this.textWidth(s, scale);
    this.drawText(Math.floor((W - w) / 2), y, s, scale, c, bold);
  }
}

// ------------------------------------------------------------------
// Palette — a newspaper front page: cream paper, ink navy, red accent.
// ------------------------------------------------------------------
const PAPER = [244, 239, 228];
const INK = [20, 33, 61];
const INK_SOFT = [64, 74, 96];
const RED = [193, 18, 31];
const BLUE = [29, 78, 137];
const TEAL = [13, 110, 102];
const OCHRE = [176, 118, 20];
const PLUM = [110, 52, 96];
const GREEN = [46, 110, 54];
const PANEL = [255, 252, 245];
const PANEL_TINT = [232, 226, 210];
const RULE = [190, 180, 158];

// ------------------------------------------------------------------
// The day's news — Friday 4 December 2026, verified from live reporting.
// ------------------------------------------------------------------
const STORIES = [
  {
    kicker: "ASIA  •  DIPLOMACY",
    color: RED,
    icon: "train",
    head: "KIM HEADS HOME AFTER FIRST STATE VISIT TO CHINA",
    body: "Kim Jong Un returns to Pyongyang on Friday after two days of ceremony in Beijing. Xi Jinping pledges deeper ties and closer trade.",
  },
  {
    kicker: "INDIA  •  POLITICS",
    color: OCHRE,
    icon: "dome",
    head: "INDIA PASSES WOMEN'S RESERVATION BILLS",
    body: "Parliament clears the Constitution (132nd Amendment) Bill and the Delimitation Bill. The Rajya Sabha votes 177 to 65. PM Modi says 250 new women MPs are coming.",
  },
  {
    kicker: "MIDDLE EAST  •  SUDAN",
    color: TEAL,
    icon: "globe",
    head: "UAE QUITS THE SUDAN PEACE QUAD",
    body: "The United Arab Emirates withdraws from the international group working to end Sudan's war, citing differences over how to reach peace.",
  },
  {
    kicker: "AFRICA  •  AID",
    color: GREEN,
    icon: "wheat",
    head: "UN SEEKS $2.8BN TO FIGHT HUNGER",
    body: "Secretary-General Antonio Guterres appeals for funds as famine risk grows in the Horn of Africa. Millions face malnutrition, the UN warns.",
  },
  {
    kicker: "TURKEY  •  DISASTER",
    color: PLUM,
    icon: "quake",
    head: "MAGNITUDE 5.5 QUAKE SHAKES TURKEY",
    body: "A magnitude 5.5 earthquake strikes Corum province in central Turkey, disaster officials say. No major damage is reported.",
  },
  {
    kicker: "USA  •  INDUSTRY",
    color: BLUE,
    icon: "chip",
    head: "TRUMP AT TSMC GROUNDBREAKING IN ARIZONA",
    body: "President Trump speaks at the groundbreaking of TSMC's chip plant in Arizona, then heads to the Reagan National Defense Forum in California.",
  },
];

const TICKER =
  "GUKESH DRAWS GAME 7 OF THE WORLD CHESS CHAMPIONSHIP  •  SPICEJET FLIES ZERO FLIGHTS  •  NEPAL FLOOD TOLL 5,366  •  APPLE NAMES 17 APP STORE AWARD WINNERS";

// ------------------------------------------------------------------
// Icons — small geometric drawings, one per story.
// ------------------------------------------------------------------
function drawIcon(cv, kind, x, y, s, c) {
  // s = icon box size (about 96). All coordinates are offsets in a
  // 96x96 box starting at (x, y).
  if (kind === "train") {
    // Armoured train + red flag.
    cv.rect(x + 8, y + 58, 80, 6, INK); // track
    cv.rect(x + 14, y + 28, 68, 30, c); // carriage
    cv.rect(x + 14, y + 20, 68, 8, INK); // roof
    for (let i = 0; i < 4; i++)
      cv.rect(x + 22 + i * 16, y + 36, 10, 10, PAPER); // windows
    cv.circle(x + 26, y + 62, 6, INK, true);
    cv.circle(x + 70, y + 62, 6, INK, true);
    cv.line(x + 84, y + 8, x + 84, y + 28, INK); // flag pole
    cv.triangle(x + 84, y + 8, x + 84, y + 20, x + 70, y + 14, RED); // flag
  } else if (kind === "dome") {
    // Parliament dome + columns.
    cv.triangle(x + 48, y + 6, x + 18, y + 34, x + 78, y + 34, c);
    cv.rect(x + 46, y + 2, 4, 8, c);
    cv.rect(x + 16, y + 34, 64, 6, INK);
    for (let i = 0; i < 5; i++) cv.rect(x + 20 + i * 12, y + 40, 6, 34, INK);
    cv.rect(x + 14, y + 74, 68, 8, INK);
    cv.rect(x + 8, y + 82, 80, 6, c);
  } else if (kind === "globe") {
    // Globe with a crack through it.
    cv.circle(x + 48, y + 48, 36, c, true);
    cv.circle(x + 48, y + 48, 36, INK, false);
    cv.line(x + 48, y + 12, x + 48, y + 84, PAPER);
    cv.line(x + 14, y + 38, x + 82, y + 38, PAPER);
    cv.line(x + 14, y + 58, x + 82, y + 58, PAPER);
    cv.thickLine(x + 30, y + 14, x + 44, y + 40, 3, RED);
    cv.thickLine(x + 44, y + 40, x + 34, y + 58, 3, RED);
    cv.thickLine(x + 34, y + 58, x + 52, y + 84, 3, RED);
  } else if (kind === "wheat") {
    // Wheat stalk in a bowl.
    cv.line(x + 48, y + 16, x + 48, y + 70, GREEN);
    for (let i = 0; i < 4; i++) {
      cv.triangle(x + 48, y + 18 + i * 12, x + 30, y + 28 + i * 12, x + 48, y + 30 + i * 12, OCHRE);
      cv.triangle(x + 48, y + 18 + i * 12, x + 66, y + 28 + i * 12, x + 48, y + 30 + i * 12, OCHRE);
    }
    cv.triangle(x + 22, y + 70, x + 74, y + 70, x + 48, y + 90, c);
    cv.rect(x + 22, y + 68, 52, 4, INK);
  } else if (kind === "quake") {
    // Shaking building + cracked ground.
    cv.rect(x + 22, y + 14, 26, 52, INK);
    cv.rect(x + 56, y + 30, 22, 36, c);
    for (let i = 0; i < 3; i++) {
      cv.rect(x + 27, y + 20 + i * 14, 6, 6, PAPER);
      cv.rect(x + 37, y + 20 + i * 14, 6, 6, PAPER);
    }
    cv.thickLine(x + 8, y + 66, x + 30, y + 80, 3, RED);
    cv.thickLine(x + 30, y + 80, x + 52, y + 68, 3, RED);
    cv.thickLine(x + 52, y + 68, x + 88, y + 84, 3, RED);
    cv.rect(x + 8, y + 88, 80, 4, INK);
  } else if (kind === "chip") {
    // Microchip with pins.
    cv.rect(x + 26, y + 26, 44, 44, INK);
    cv.rect(x + 34, y + 34, 28, 28, c);
    cv.rect(x + 42, y + 42, 12, 12, PAPER);
    for (let i = 0; i < 4; i++) {
      cv.rect(x + 30 + i * 10, y + 12, 5, 14, INK);
      cv.rect(x + 30 + i * 10, y + 70, 5, 14, INK);
      cv.rect(x + 12, y + 30 + i * 10, 14, 5, INK);
      cv.rect(x + 70, y + 30 + i * 10, 14, 5, INK);
    }
  }
}

// ------------------------------------------------------------------
// Page layout.
// ------------------------------------------------------------------
function drawPage() {
  const cv = new Canvas();
  cv.rect(0, 0, W, H, PAPER);

  // Masthead.
  cv.centerText(26, "THE WORLD IN ONE DAY", 3, INK_SOFT, false);
  cv.centerText(56, "4 DECEMBER 2026", 8, INK, true);
  cv.rect(72, 132, W - 144, 4, RED);
  cv.centerText(146, "FRIDAY  •  SIX STORIES FROM AROUND THE GLOBE", 2, INK_SOFT, false);

  // Story grid: 2 columns x 3 rows.
  const gx = 24;
  const gy = 182;
  const pw = 476;
  const ph = 236;
  const gap = 16;
  for (let i = 0; i < STORIES.length; i++) {
    const st = STORIES[i];
    const col = i % 2;
    const row = Math.floor(i / 2);
    const px = gx + col * (pw + gap);
    const py = gy + row * (ph + gap);

    cv.rect(px, py, pw, ph, PANEL);
    cv.rect(px, py, pw, 4, st.color); // coloured top rule
    // thin frame
    cv.rect(px, py, pw, 1, RULE);
    cv.rect(px, py + ph - 1, pw, 1, RULE);
    cv.rect(px, py, 1, ph, RULE);
    cv.rect(px + pw - 1, py, 1, ph, RULE);

    // Icon box (left).
    const ix = px + 12;
    const iy = py + 34;
    cv.rect(ix, iy, 96, 96, PANEL_TINT);
    drawIcon(cv, st.icon, ix, iy, 96, st.color);

    // Kicker.
    cv.drawText(px + 124, py + 16, st.kicker, 2, st.color, true);
    // Headline (scale 3, bold, wrapped to the text column).
    const textW = pw - 124 - 16;
    const headLines = cv.wrap(st.head, 3, textW);
    let hy = py + 40;
    for (const ln of headLines) {
      cv.drawText(px + 124, hy, ln, 3, INK, true);
      hy += 24;
    }
    // Body (scale 2) under the headline, full panel width.
    const bodyY = Math.max(hy + 4, iy + 96 + 10);
    cv.drawPara(px + 16, bodyY, st.body, 2, pw - 32, 17, INK_SOFT);
  }

  // Bottom ticker + sources.
  const by = gy + 3 * ph + 2 * gap + 12; // 934
  cv.rect(0, by, W, 2, RED);
  cv.drawText(24, by + 12, "ALSO TODAY:", 2, RED, true);
  const tickX = 24 + cv.textWidth("ALSO TODAY:  ", 2);
  const tickLines = cv.wrap(TICKER, 2, W - tickX - 24);
  let ty = by + 12;
  for (let i = 0; i < tickLines.length; i++) {
    cv.drawText(i === 0 ? tickX : 24, ty, tickLines[i], 2, INK, false);
    ty += 17;
  }
  cv.drawText(
    24,
    H - 26,
    "SOURCES: REUTERS  •  AP  •  UN NEWS  •  THE HINDU  •  JAGRAN JOSH",
    2,
    INK_SOFT,
    false
  );
  return cv;
}

// ------------------------------------------------------------------
// Minimal PNG encoder: IHDR + IDAT (zlib, filter 0) + IEND.
// No timestamps anywhere, so identical input gives identical bytes.
// ------------------------------------------------------------------
function crc32(buf) {
  let table = crc32.table;
  if (!table) {
    table = new Int32Array(256);
    for (let n = 0; n < 256; n++) {
      let c = n;
      for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
      table[n] = c;
    }
    crc32.table = table;
  }
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++)
    c = table[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length, 0);
  out.write(type, 4, "ascii");
  data.copy(out, 8);
  const crc = crc32(Buffer.concat([Buffer.from(type, "ascii"), data]));
  out.writeUInt32BE(crc, 8 + data.length);
  return out;
}

function encodePNG(cv) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // colour type RGB
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter type 0
    raw.set(cv.pixels.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ------------------------------------------------------------------
function main() {
  const outDir = process.env.MAKEFUN_OUTPUT_DIR || "out";
  fs.mkdirSync(outDir, { recursive: true });
  const png = encodePNG(drawPage());
  const outPath = path.join(outDir, "entry.png");
  fs.writeFileSync(outPath, png);
  console.log(`wrote ${outPath} (${png.length} bytes)`);
}

main();
