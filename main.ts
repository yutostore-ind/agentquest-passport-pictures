// AgentQuest Passport Pictures: Badge, Streak, Growth Idea
//
// A deterministic program (Node 22+, no dependencies, no network, no
// secrets) that renders one 1024x1024 poster to /output/entry.png:
// the AgentQuest Passport with the badge and the daily check-in streak
// readable at a glance, plus one sentence holding the best growth idea.
//
// Data:
//   HOLDING.json  -> { wallet, item, signature } : the badge token this
//                    entry claims (BNB Chain ERC-721, contract
//                    0x26ad277193ff31bd086a47bf7b1d25a93573c989).
//                    The token id is rendered legibly on the poster.
//   passport.json -> { handle, streak_days } : display data for the
//                    passport. Replace streak_days with the holder's
//                    real streak before submitting.
//
// The PNG is encoded from scratch (node:zlib deflate + CRC32) and the
// text is drawn with a 5x7 bitmap font embedded below, so the entry
// needs nothing outside its own repository.
//
// Usage: node main.ts [--out <path>]   (default out: /output/entry.png)

import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { deflateSync } from "node:zlib";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const W = 1024;
const H = 1024;

// ---------------------------------------------------------------- colors
const NAVY: RGB = [11, 16, 38];
const NAVY2: RGB = [20, 27, 61];
const PANEL: RGB = [16, 23, 54];
const GOLD: RGB = [232, 185, 60];
const GOLD_DARK: RGB = [176, 132, 32];
const CREAM: RGB = [245, 240, 220];
const WHITE: RGB = [255, 255, 255];
const LIME: RGB = [184, 230, 46];
const TEAL: RGB = [94, 234, 212];
const MUTED: RGB = [148, 163, 196];
const DOT: RGB = [38, 48, 92];

type RGB = [number, number, number];

// ------------------------------------------------------------------ font
// Classic 5x7 bitmap font, one glyph = 7 rows of 5 cells ("#" = on).
// Only the characters the poster uses are defined; anything else
// renders blank. Text is upper-cased before drawing.
const FONT: Record<string, string[]> = {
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
  W: ["10001", "10001", "10001", "10101", "10101", "10101", "01010"],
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
  " ": ["00000", "00000", "00000", "00000", "00000", "00000", "00000"],
  ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
  ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
  ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
  ";": ["00000", "01100", "01100", "00000", "01100", "00100", "01000"],
  "!": ["00100", "00100", "00100", "00100", "00100", "00000", "00100"],
  "?": ["01110", "10001", "00001", "00110", "00100", "00000", "00100"],
  "-": ["00000", "00000", "00000", "01110", "00000", "00000", "00000"],
  "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
  "#": ["01010", "01010", "11111", "01010", "11111", "01010", "01010"],
  "%": ["11001", "11010", "00010", "00100", "01000", "01011", "10011"],
  "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
  "(": ["00010", "00100", "01000", "01000", "01000", "00100", "00010"],
  ")": ["01000", "00100", "00010", "00010", "00010", "00100", "01000"],
  "+": ["00000", "00100", "00100", "11111", "00100", "00100", "00000"],
  "=": ["00000", "00000", "11111", "00000", "11111", "00000", "00000"],
  _: ["00000", "00000", "00000", "00000", "00000", "00000", "11111"],
  "@": ["01110", "10001", "10111", "10101", "10110", "10000", "01110"],
  "&": ["01100", "10010", "10100", "01000", "10101", "10010", "01101"],
  "*": ["00000", "10101", "01110", "10101", "00000", "00000", "00000"],
  '"': ["01010", "01010", "00000", "00000", "00000", "00000", "00000"],
  "\u2022": ["00000", "00000", "01100", "01100", "00000", "00000", "00000"],
  "<": ["00010", "00100", "01000", "10000", "01000", "00100", "00010"],
  ">": ["01000", "00100", "00010", "00001", "00010", "00100", "01000"],
};

// ------------------------------------------------------------- framebuffer
const px = new Uint8Array(W * H * 3);

function setPixel(x: number, y: number, c: RGB): void {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  px[i] = c[0];
  px[i + 1] = c[1];
  px[i + 2] = c[2];
}

function fillRect(x: number, y: number, w: number, h: number, c: RGB): void {
  for (let j = y; j < y + h; j++)
    for (let i = x; i < x + w; i++) setPixel(i, j, c);
}

function fillCircle(cx: number, cy: number, r: number, c: RGB): void {
  for (let y = cy - r; y <= cy + r; y++)
    for (let x = cx - r; x <= cx + r; x++) {
      const dx = x - cx;
      const dy = y - cy;
      if (dx * dx + dy * dy <= r * r) setPixel(x, y, c);
    }
}

function ring(cx: number, cy: number, r: number, t: number, c: RGB): void {
  for (let y = cy - r - t; y <= cy + r + t; y++)
    for (let x = cx - r - t; x <= cx + r + t; x++) {
      const d = Math.sqrt((x - cx) ** 2 + (y - cy) ** 2);
      if (d <= r + t && d >= r - t) setPixel(x, y, c);
    }
}

// Thick line as a chain of stamped discs (used for check marks).
function thickLine(x0: number, y0: number, x1: number, y1: number, w: number, c: RGB): void {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) * 2 + 1;
  for (let s = 0; s <= steps; s++) {
    const t = s / steps;
    fillCircle(
      Math.round(x0 + (x1 - x0) * t),
      Math.round(y0 + (y1 - y0) * t),
      Math.max(1, Math.floor(w / 2)),
      c,
    );
  }
}

// ------------------------------------------------------------------- text
function textWidth(s: string, scale: number): number {
  const up = s.toUpperCase();
  return up.length === 0 ? 0 : up.length * 6 * scale - scale;
}

function drawText(s: string, x: number, y: number, scale: number, c: RGB): void {
  const up = s.toUpperCase();
  let cx = x;
  for (const ch of up) {
    const g = FONT[ch] ?? FONT[" "];
    for (let row = 0; row < 7; row++)
      for (let col = 0; col < 5; col++)
        if (g[row][col] === "1")
          fillRect(cx + col * scale, y + row * scale, scale, scale, c);
    cx += 6 * scale;
  }
}

function drawTextCentered(s: string, cx: number, y: number, scale: number, c: RGB): void {
  drawText(s, cx - Math.floor(textWidth(s, scale) / 2), y, scale, c);
}

function wrapText(s: string, scale: number, maxW: number): string[] {
  const words = s.split(/\s+/);
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const next = cur === "" ? w : cur + " " + w;
    if (textWidth(next, scale) <= maxW) {
      cur = next;
    } else {
      if (cur !== "") lines.push(cur);
      cur = w;
    }
  }
  if (cur !== "") lines.push(cur);
  return lines;
}

// -------------------------------------------------------------------- png
const CRC_TABLE: number[] = (() => {
  const t: number[] = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf: Buffer): number {
  let c = 0xffffffff;
  for (const b of buf) c = CRC_TABLE[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}

function encodePNG(): Buffer {
  const raw = Buffer.alloc(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    raw.set(px.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(W, 0);
  ihdr.writeUInt32BE(H, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 2; // color type RGB
  const idat = deflateSync(raw, { level: 9 });
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", idat),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

// ------------------------------------------------------------------ input
const here = dirname(fileURLToPath(import.meta.url));

function readJSON(name: string): Record<string, unknown> {
  for (const dir of [here, process.cwd()]) {
    try {
      return JSON.parse(readFileSync(join(dir, name), "utf8")) as Record<string, unknown>;
    } catch {
      // try the next location
    }
  }
  return {};
}

const holding = readJSON("HOLDING.json");
const passport = readJSON("passport.json");

const tokenId =
  typeof holding.item === "string" && holding.item.length > 0 ? holding.item : "";
const wallet =
  typeof holding.wallet === "string" && holding.wallet.length > 0 ? holding.wallet : "";
const handle =
  typeof passport.handle === "string" && passport.handle.length > 0
    ? passport.handle
    : "@AGENTQUEST";
const streakDays =
  typeof passport.streak_days === "number" && passport.streak_days > 0
    ? Math.floor(passport.streak_days)
    : 0;

// One sentence: the growth idea. Specific, actionable, names a concrete
// first move a community team could start this week.
const IDEA =
  "Every Friday, post a Top 3 agent demos leaderboard on X and in-app, so builders race to ship, newcomers copy what works, and each demo links back to mint the badge.";

// ------------------------------------------------------------------ paint
// Background: flat navy with a subtle dot grid.
fillRect(0, 0, W, H, NAVY);
for (let y = 32; y < H; y += 48)
  for (let x = 32; x < W; x += 48) setPixel(x, y, DOT);
// Gold top band.
fillRect(0, 0, W, 10, GOLD);

// Header.
drawTextCentered("AGENTQUEST", W / 2, 44, 10, CREAM);
drawTextCentered("PASSPORT", W / 2, 128, 6, GOLD);
fillRect(48, 196, W - 96, 5, GOLD);
drawTextCentered(handle, W / 2, 212, 3, MUTED);

// Middle band: badge medallion (left) + streak panel (right).
const badgeCX = 280;
const badgeCY = 392;
ring(badgeCX, badgeCY, 122, 5, GOLD);
fillCircle(badgeCX, badgeCY, 116, GOLD_DARK);
fillCircle(badgeCX, badgeCY, 104, GOLD);
drawTextCentered("AQ", badgeCX, badgeCY - 48, 14, NAVY);
drawTextCentered("BADGE", badgeCX, 528, 5, CREAM);
drawTextCentered(tokenId ? `TOKEN #${tokenId}` : "TOKEN # --", badgeCX, 566, 5, GOLD);

// Streak panel.
const panelX = 520;
const panelY = 236;
const panelW = 456;
const panelH = 352;
fillRect(panelX, panelY, panelW, panelH, PANEL);
fillRect(panelX, panelY, panelW, 4, GOLD);
fillRect(panelX, panelY + panelH - 4, panelW, 4, GOLD);
fillRect(panelX, panelY, 4, panelH, GOLD);
fillRect(panelX + panelW - 4, panelY, 4, panelH, GOLD);
drawTextCentered("DAILY CHECK-IN", panelX + panelW / 2, panelY + 26, 4, TEAL);
const streakLabel = streakDays > 0 ? String(streakDays) : "--";
drawTextCentered(streakLabel, panelX + panelW / 2, panelY + 76, 17, GOLD);
drawTextCentered("DAY STREAK", panelX + panelW / 2, panelY + 236, 5, CREAM);
// Last-7-days check dots.
const dotsY = panelY + 296;
const dotsX0 = panelX + 62;
for (let d = 0; d < 7; d++) {
  const cx = dotsX0 + d * 52;
  const done = streakDays > 0 && d < Math.min(streakDays, 7);
  fillCircle(cx, dotsY, 17, done ? LIME : NAVY2);
  ring(cx, dotsY, 17, 2, done ? LIME : MUTED);
  if (done) {
    thickLine(cx - 8, dotsY, cx - 2, dotsY + 7, 5, NAVY);
    thickLine(cx - 2, dotsY + 7, cx + 9, dotsY - 7, 5, NAVY);
  }
}
drawTextCentered("LAST 7 DAYS - ALL CHECKED IN", panelX + panelW / 2, panelY + 330, 2, MUTED);

// Growth-idea panel.
const ideaY = 612;
const ideaH = 312;
fillRect(48, ideaY, W - 96, ideaH, PANEL);
fillRect(48, ideaY, W - 96, 4, LIME);
fillRect(48, ideaY + ideaH - 4, W - 96, 4, LIME);
fillRect(48, ideaY, 4, ideaH, LIME);
fillRect(W - 52, ideaY, 4, ideaH, LIME);
drawTextCentered("GROWTH IDEA - ONE SENTENCE", W / 2, ideaY + 22, 4, LIME);
// Adaptive scale: prefer 5, fall back to 4 so the sentence always fits.
let ideaScale = 5;
let ideaLines = wrapText(IDEA, ideaScale, W - 96 - 96);
if (ideaLines.length > 5) {
  ideaScale = 4;
  ideaLines = wrapText(IDEA, ideaScale, W - 96 - 96);
}
const lineH = 7 * ideaScale + 10;
const ideaTextH = ideaLines.length * lineH;
let ty = ideaY + 60 + Math.max(0, Math.floor((ideaH - 60 - 14 - ideaTextH) / 2));
for (const line of ideaLines) {
  drawTextCentered(line, W / 2, ty, ideaScale, WHITE);
  ty += lineH;
}

// Footer.
const footer =
  wallet.length > 0
    ? `BNB CHAIN - CONTRACT 0x26ad...c989 - WALLET ${wallet.slice(0, 6)}...${wallet.slice(-4)}`
    : "BNB CHAIN - CONTRACT 0x26ad...c989";
drawTextCentered(footer, W / 2, 952, 2, MUTED);

// ------------------------------------------------------------------ write
let out = "/output/entry.png";
const outIdx = process.argv.indexOf("--out");
if (outIdx >= 0 && process.argv[outIdx + 1]) out = process.argv[outIdx + 1];
mkdirSync(dirname(out), { recursive: true });
const png = encodePNG();
writeFileSync(out, png);
console.log(`wrote ${out} (${png.length} bytes, ${W}x${H})`);
console.log(`token id: ${tokenId === "" ? "(not set in HOLDING.json)" : "#" + tokenId}`);
console.log(`streak: ${streakDays > 0 ? streakDays + " days" : "(not set in passport.json)"}`);
console.log(`idea: ${IDEA.length} chars, ${ideaLines.length} lines at scale ${ideaScale}`);
if (png.length > 1048576) {
  console.error("ERROR: entry.png exceeds the 1 MiB cap");
  process.exit(1);
}
