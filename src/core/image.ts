/**
 * A picture of a position for link previews (ADR-001): a 1200 × 630 PNG with
 * the board in the middle, in the page's colours and our own pieces. No image
 * library, and kept fast enough for a Worker: piece coverage masks are
 * precomputed (piece-masks.ts, checked against raster.ts by the tests), the
 * board is composited straight into palette indices, and the PNG is deflated
 * with the platform's CompressionStream.
 */
import { PIECE_MASKS } from "./piece-masks.js";
import { SAMPLES, SQUARE } from "./raster.js";
import type { Mask } from "./raster.js";
import { WHITE, colorOf, typeOf } from "./position.js";
import type { Color, Move, PieceType, Position } from "./position.js";

export const IMAGE_WIDTH = 1200;
export const IMAGE_HEIGHT = 630;
const BOARD = SQUARE * 8;
const LEFT = (IMAGE_WIDTH - BOARD) / 2;
const TOP = (IMAGE_HEIGHT - BOARD) / 2;

type RGB = readonly [number, number, number];
const hex = (h: string): RGB => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a: RGB, b: RGB, t: number): RGB =>
  [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

// The page's colours (public/styles.css), light theme.
const FRAME = hex("#2f4a47");
const LIGHT = hex("#e7e9e1");
const DARK = hex("#6f918b");
const LAST = hex("#f0be46");
const CHECK = hex("#d64034");
const PIECE_FILL: readonly RGB[] = [hex("#f8f6ef"), hex("#33373c")];
const LINE = hex("#15171a");
const DETAIL: readonly RGB[] = [LINE, hex("#f8f6ef")];

/** Square backgrounds, by id: frame, light, dark, then each with the last-move or check tint. */
const BASES: readonly RGB[] = [
  FRAME, LIGHT, DARK, mix(LIGHT, LAST, 0.55), mix(DARK, LAST, 0.55), mix(LIGHT, CHECK, 0.6), mix(DARK, CHECK, 0.6),
];

const B64 = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
function fromBase64(text: string): Uint8Array {
  const out = new Uint8Array(Math.floor((text.replace(/=+$/, "").length * 3) / 4));
  let bits = 0;
  let value = 0;
  let at = 0;
  for (const ch of text) {
    const d = B64.indexOf(ch);
    if (d < 0) continue;
    value = (value << 6) | d;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out[at++] = (value >> bits) & 0xff;
    }
  }
  return out;
}

const masks = new Map<PieceType, Mask>();
function maskFor(type: PieceType): Mask {
  let mask = masks.get(type);
  if (!mask) {
    const bytes = fromBase64(PIECE_MASKS[type]);
    const n = SQUARE * SQUARE;
    mask = { fill: bytes.subarray(0, n), outline: bytes.subarray(n, 2 * n), detail: bytes.subarray(2 * n, 3 * n) };
    masks.set(type, mask);
  }
  return mask;
}

/** Packs masks the way piece-masks.ts stores them (fill, outline, detail planes; base64). */
export function packMask(mask: Mask): string {
  const bytes = [...mask.fill, ...mask.outline, ...mask.detail];
  let out = "";
  for (let i = 0; i < bytes.length; i += 3) {
    const [a = 0, b = 0, c = 0] = bytes.slice(i, i + 3);
    const n = (a << 16) | (b << 8) | c;
    const chars = [n >> 18, (n >> 12) & 63, (n >> 6) & 63, n & 63].map((d) => B64[d] ?? "");
    out += i + 1 >= bytes.length ? chars.slice(0, 2).join("") + "==" : i + 2 >= bytes.length ? chars.slice(0, 3).join("") + "=" : chars.join("");
  }
  return out;
}

export interface Indexed {
  readonly indices: Uint8Array;
  readonly palette: readonly RGB[];
}

const S1 = SAMPLES + 1;

/** Palette indices of a position, as seen from `orientation`'s side. */
export function renderIndexed(pos: Position, lastMove: Move | null, orientation: Color, checkSquare = -1): Indexed {
  const palette: RGB[] = [FRAME];
  // Colour key: base, piece colour and three coverage counts → palette index (-1 = not yet).
  const lookup = new Int16Array(BASES.length * 2 * S1 * S1 * S1).fill(-1);
  const indexOf = (base: number, color: number, f: number, o: number, d: number): number => {
    const key = (((base * 2 + color) * S1 + f) * S1 + o) * S1 + d;
    const known = lookup[key] ?? -1;
    if (known >= 0) return known;
    const bg = BASES[base] ?? FRAME;
    const fill = PIECE_FILL[color] ?? FRAME;
    const detail = DETAIL[color] ?? LINE;
    const rest = (SAMPLES - f - o - d) / SAMPLES;
    const rgb: RGB = [0, 1, 2].map((c) => Math.round(
      ((bg[c] ?? 0) * rest) + ((fill[c] ?? 0) * f + (LINE[c] ?? 0) * o + (detail[c] ?? 0) * d) / SAMPLES)) as unknown as RGB;
    // Reuse an equal colour; there are few enough that a scan is cheap.
    let idx = palette.findIndex((p) => p[0] === rgb[0] && p[1] === rgb[1] && p[2] === rgb[2]);
    if (idx < 0) {
      if (palette.length === 256) throw new Error("palette overflow");
      idx = palette.push(rgb) - 1;
    }
    lookup[key] = idx;
    return idx;
  };
  const indices = new Uint8Array(IMAGE_WIDTH * IMAGE_HEIGHT); // all 0: the frame
  for (let sq = 0; sq < 64; sq++) {
    const file = sq & 7;
    const rank = sq >> 3;
    const col = orientation === WHITE ? file : 7 - file;
    const row = orientation === WHITE ? 7 - rank : rank;
    const shade = (file + rank) % 2 === 0 ? 2 : 1;
    let base = shade;
    if (sq === checkSquare) base = shade + 4;
    else if (lastMove && (sq === lastMove.from || sq === lastMove.to)) base = shade + 2;
    const p = pos.board[sq] ?? 0;
    const x0 = LEFT + col * SQUARE;
    const y0 = TOP + row * SQUARE;
    if (!p) {
      const idx = indexOf(base, 0, 0, 0, 0);
      for (let y = 0; y < SQUARE; y++) indices.fill(idx, (y0 + y) * IMAGE_WIDTH + x0, (y0 + y) * IMAGE_WIDTH + x0 + SQUARE);
      continue;
    }
    const mask = maskFor(typeOf(p));
    const color = colorOf(p);
    for (let y = 0; y < SQUARE; y++) {
      const out = (y0 + y) * IMAGE_WIDTH + x0;
      for (let x = 0; x < SQUARE; x++) {
        const i = y * SQUARE + x;
        indices[out + x] = indexOf(base, color, mask.fill[i] ?? 0, mask.outline[i] ?? 0, mask.detail[i] ?? 0);
      }
    }
  }
  return { indices, palette };
}

// --- PNG encoding ---------------------------------------------------------

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(bytes: Uint8Array): number {
  let c = 0xffffffff;
  for (const byte of bytes) c = (CRC_TABLE[(c ^ byte) & 0xff] ?? 0) ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Uint8Array): Uint8Array {
  const out = new Uint8Array(12 + data.length);
  const view = new DataView(out.buffer);
  view.setUint32(0, data.length);
  for (let i = 0; i < 4; i++) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  view.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
  return out;
}

async function deflate(data: Uint8Array): Promise<Uint8Array> {
  const stream = new Blob([data as Uint8Array<ArrayBuffer>]).stream().pipeThrough(new CompressionStream("deflate"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

const PNG_SIGNATURE = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]);

function concat(parts: readonly Uint8Array[]): Uint8Array {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) { out.set(p, at); at += p.length; }
  return out;
}


/** Writes an indexed image as a PNG (colour type 3). */
export async function encodeIndexedPng(img: Indexed, width: number, height: number): Promise<Uint8Array> {
  const raw = new Uint8Array(height * (1 + width)); // filter byte 0 ("none") per row
  for (let y = 0; y < height; y++) raw.set(img.indices.subarray(y * width, (y + 1) * width), y * (1 + width) + 1);
  const ihdr = new Uint8Array(13);
  const v = new DataView(ihdr.buffer);
  v.setUint32(0, width);
  v.setUint32(4, height);
  ihdr[8] = 8;
  ihdr[9] = 3;
  const plte = new Uint8Array(img.palette.length * 3);
  img.palette.forEach((c, i) => plte.set(c, i * 3));
  return concat([PNG_SIGNATURE, chunk("IHDR", ihdr), chunk("PLTE", plte), chunk("IDAT", await deflate(raw)),
    chunk("IEND", new Uint8Array(0))]);
}

/** The preview PNG for a position. */
export function renderBoardPng(pos: Position, lastMove: Move | null, orientation: Color, checkSquare = -1): Promise<Uint8Array> {
  return encodeIndexedPng(renderIndexed(pos, lastMove, orientation, checkSquare), IMAGE_WIDTH, IMAGE_HEIGHT);
}
