// main.ts
// Summary: Deterministic 1024x1024 PNG front-page summarizing world news of 3 December 2026.
// Last modified: 2026-12-04 — v1
// No network, no wall clock, no randomness: identical bytes on every run.

import { deflateSync } from "node:zlib";
import { writeFileSync, mkdirSync, chmodSync } from "node:fs";
import { join } from "node:path";

const W = 1024;
const H = 1024;
const OUT = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// ---------------------------------------------------------------- pixels
const buf = new Uint8Array(W * H * 3);
const px = (x: number, y: number, r: number, g: number, b: number) => {
  if (x < 0 || y < 0 || x >= W || y >= H) return;
  const i = (y * W + x) * 3;
  buf[i] = r; buf[i + 1] = g; buf[i + 2] = b;
};
const rect = (x: number, y: number, w: number, h: number, r: number, g: number, b: number) => {
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) px(i, j, r, g, b);
};
const hline = (x: number, y: number, w: number, r: number, g: number, b: number) =>
  rect(x, y, w, 1, r, g, b);

// ---------------------------------------------------------------- PNG encode (8-bit RGB, filter 0)
const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  CRC_TABLE[n] = c >>> 0;
}
const crc32 = (b: Uint8Array) => {
  let c = 0xffffffff;
  for (const v of b) c = CRC_TABLE[(c ^ v) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};
const chunk = (type: string, data: Uint8Array): Uint8Array => {
  const len = data.length;
  const out = new Uint8Array(12 + len);
  const dv = new DataView(out.buffer);
  dv.setUint32(0, len);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  dv.setUint32(8 + len, crc32(out.subarray(4, 8 + len)));
  return out;
};
const encodePNG = (): Uint8Array => {
  const ihdr = new Uint8Array(13);
  new DataView(ihdr.buffer).setUint32(0, W);
  new DataView(ihdr.buffer).setUint32(4, H);
  ihdr[8] = 8; ihdr[9] = 2; // bit depth 8, color type 2 (RGB)
  const raw = new Uint8Array(H * (1 + W * 3));
  for (let y = 0; y < H; y++) {
    raw[y * (1 + W * 3)] = 0; // filter: none
    raw.set(buf.subarray(y * W * 3, (y + 1) * W * 3), y * (1 + W * 3) + 1);
  }
  const idat = deflateSync(raw, { level: 9 });
  const sig = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);
  const parts = [sig, chunk("IHDR", ihdr), chunk("IDAT", idat), chunk("IEND", new Uint8Array(0))];
  const total = parts.reduce((s, p) => s + p.length, 0);
  const out = new Uint8Array(total);
  let o = 0;
  for (const p of parts) { out.set(p, o); o += p.length; }
  return out;
};

// ---------------------------------------------------------------- 5x7 bitmap font (bit4 = leftmost column)
// rows top->bottom; 0b11111 = all five columns on
type Glyph = number[];
const FONT: Record<string, Glyph> = {
  " ": [0, 0, 0, 0, 0, 0, 0],
  A: [0x0e, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  B: [0x1e, 0x11, 0x11, 0x1e, 0x11, 0x11, 0x1e],
  C: [0x0e, 0x11, 0x10, 0x10, 0x10, 0x11, 0x0e],
  D: [0x1e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x1e],
  E: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x1f],
  F: [0x1f, 0x10, 0x10, 0x1e, 0x10, 0x10, 0x10],
  G: [0x0e, 0x11, 0x10, 0x17, 0x11, 0x11, 0x0e],
  H: [0x11, 0x11, 0x11, 0x1f, 0x11, 0x11, 0x11],
  I: [0x0e, 0x04, 0x04, 0x04, 0x04, 0x04, 0x0e],
  J: [0x07, 0x02, 0x02, 0x02, 0x02, 0x12, 0x0c],
  K: [0x11, 0x12, 0x14, 0x18, 0x14, 0x12, 0x11],
  L: [0x10, 0x10, 0x10, 0x10, 0x10, 0x10, 0x1f],
  M: [0x11, 0x1b, 0x15, 0x15, 0x11, 0x11, 0x11],
  N: [0x11, 0x19, 0x15, 0x13, 0x11, 0x11, 0x11],
  O: [0x0e, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  P: [0x1e, 0x11, 0x11, 0x1e, 0x10, 0x10, 0x10],
  Q: [0x0e, 0x11, 0x11, 0x11, 0x15, 0x12, 0x0d],
  R: [0x1e, 0x11, 0x11, 0x1e, 0x14, 0x12, 0x11],
  S: [0x0f, 0x10, 0x10, 0x0e, 0x01, 0x01, 0x1e],
  T: [0x1f, 0x04, 0x04, 0x04, 0x04, 0x04, 0x04],
  U: [0x11, 0x11, 0x11, 0x11, 0x11, 0x11, 0x0e],
  V: [0x11, 0x11, 0x11, 0x11, 0x11, 0x0a, 0x04],
  W: [0x11, 0x11, 0x11, 0x15, 0x15, 0x1b, 0x11],
  X: [0x11, 0x11, 0x0a, 0x04, 0x0a, 0x11, 0x11],
  Y: [0x11, 0x11, 0x0a, 0x04, 0x04, 0x04, 0x04],
  Z: [0x1f, 0x01, 0x02, 0x04, 0x08, 0x10, 0x1f],
  "0": [0x0e, 0x11, 0x13, 0x15, 0x19, 0x11, 0x0e],
  "1": [0x04, 0x0c, 0x04, 0x04, 0x04, 0x04, 0x0e],
  "2": [0x0e, 0x11, 0x01, 0x02, 0x04, 0x08, 0x1f],
  "3": [0x1f, 0x02, 0x04, 0x02, 0x01, 0x11, 0x0e],
  "4": [0x02, 0x06, 0x0a, 0x12, 0x1f, 0x02, 0x02],
  "5": [0x1f, 0x10, 0x1e, 0x01, 0x01, 0x11, 0x0e],
  "6": [0x06, 0x08, 0x10, 0x1e, 0x11, 0x11, 0x0e],
  "7": [0x1f, 0x01, 0x02, 0x04, 0x08, 0x08, 0x08],
  "8": [0x0e, 0x11, 0x11, 0x0e, 0x11, 0x11, 0x0e],
  "9": [0x0e, 0x11, 0x11, 0x0f, 0x01, 0x02, 0x0c],
  ".": [0, 0, 0, 0, 0, 0x06, 0x06],
  ",": [0, 0, 0, 0, 0, 0x06, 0x04],
  ":": [0, 0x06, 0x06, 0, 0x06, 0x06, 0],
  "-": [0, 0, 0, 0x0e, 0, 0, 0],
};
const CH = 6; // glyph width 5 + 1 px gap, in font units
const adv = (ch: string) => (FONT[ch] ? CH : 0);
const textW = (s: string, scale: number) =>
  [...s].reduce((w, c) => w + adv(c) * scale, 0) - scale;

// draw text at (x, y) top-left, scale = pixel multiplier; returns advance width
const text = (s: string, x: number, y: number, scale: number, r: number, g: number, b: number) => {
  let cx = x;
  for (const ch of s) {
    const glyph = FONT[ch];
    if (glyph) {
      for (let row = 0; row < 7; row++) {
        const bits = glyph[row];
        for (let col = 0; col < 5; col++) {
          if (bits & (1 << (4 - col))) {
            rect(cx + col * scale, y + row * scale, scale, scale, r, g, b);
          }
        }
      }
    }
    cx += CH * scale;
  }
  return cx - x - scale;
};
const textC = (s: string, y: number, scale: number, r: number, g: number, b: number) =>
  text(s, Math.floor((W - textW(s, scale)) / 2), y, scale, r, g, b);

// wrap into lines that fit maxWidth (font units x scale)
const wrap = (s: string, scale: number, maxWidth: number): string[] => {
  const words = s.split(" ");
  const lines: string[] = [];
  let cur = "";
  for (const w of words) {
    const cand = cur ? cur + " " + w : w;
    if (textW(cand, scale) <= maxWidth || !cur) {
      cur = cand;
    } else {
      lines.push(cur);
      cur = w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
};

// ---------------------------------------------------------------- stories (public reports of 3 Dec 2026)
const STORIES = [
  { src: "ASSOCIATED PRESS", head: "KYIV STRUCK FOR THIRD STRAIGHT DAY AS RUSSIAN ATTACK KILLS FOUR" },
  { src: "USA TODAY", head: "TRUMP ISSUES 63 PARDONS AND COMMUTATIONS" },
  { src: "THE HINDU", head: "TRUMP SIGNS BILL SPEEDING PERMITS FOR ENERGY AND INFRASTRUCTURE" },
  { src: "MULTIPLE AGENCIES", head: "STRAIT OF HORMUZ: IRAN HITTING SHIPS AND US DRONES" },
];

const INK = [17, 17, 17], PAPER = [246, 242, 232], RED = [176, 32, 32], GRAY = [110, 105, 95];
const M = 48; // margin

rect(0, 0, W, H, ...PAPER);
// masthead
textC("THE WORLD TODAY", 52, 6, ...INK);
textC("DECEMBER 3, 2026", 110, 2, ...GRAY);
hline(M, 142, W - 2 * M, ...INK);
hline(M, 146, W - 2 * M, ...INK);
// lede
const lede = wrap("BRIEF SUMMARIES OF FOUR WORLD STORIES - KYIV STRUCK AGAIN, WASHINGTON ACTS AT HOME, AND THE GULF WATERWAY TENSES.", 2, W - 2 * M - 80);
let y = 172;
for (const ln of lede) { textC(ln, y, 2, ...GRAY); y += 20; }
y += 8;
// stories
for (const s of STORIES) {
  text(s.src, M, y, 2, ...RED);
  y += 22;
  for (const ln of wrap(s.head, 2, W - 2 * M)) {
    text(ln, M, y, 2, ...INK);
    y += 20;
  }
  y += 12;
  hline(M, y, W - 2 * M, 200, 196, 186);
  y += 28;
}
// footer
hline(M, H - 64, W - 2 * M, ...INK);
textC("ONE IMAGE - WORLD NEWS OF 3 DECEMBER 2026", H - 46, 2, ...GRAY);

// ---------------------------------------------------------------- run
mkdirSync(OUT, { recursive: true });
const file = join(OUT, "entry.png");
writeFileSync(file, encodePNG());
chmodSync(file, 0o644);