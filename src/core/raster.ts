/**
 * The slow, exact rasterizer for piece shapes. It runs in tests (and to
 * regenerate src/core/piece-masks.ts), not per request: see image.ts.
 */
import { OUTLINE, PIECE_SHAPES } from "./pieces.js";
import type { Shape } from "./pieces.js";
import type { PieceType } from "./position.js";

export const SQUARE = 72;
/** Pieces fill this share of a square, as on the page. */
export const PIECE_SCALE = 0.88;
/** Subsamples per pixel side (4 × 4 per pixel). */
const SS = 4;
export const SAMPLES = SS * SS;

/** Per pixel, how many subsamples land on fill, outline and detail lines. */
export interface Mask {
  readonly fill: Uint8Array;
  readonly outline: Uint8Array;
  readonly detail: Uint8Array;
}

function segmentDistance(px: number, py: number, ax: number, ay: number, bx: number, by: number): number {
  const dx = bx - ax;
  const dy = by - ay;
  const len = dx * dx + dy * dy;
  const t = len === 0 ? 0 : Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / len));
  return Math.hypot(px - (ax + t * dx), py - (ay + t * dy));
}

function insidePolygon(px: number, py: number, pts: readonly (readonly [number, number])[]): boolean {
  let inside = false;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
    const [xi, yi] = pts[i] ?? [0, 0];
    const [xj, yj] = pts[j] ?? [0, 0];
    if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** 0 nothing, 1 fill, 2 outline, 3 detail: what the topmost shape paints at (x, y) in the 100-unit box. */
function paintAt(shapes: readonly Shape[], x: number, y: number): number {
  const half = OUTLINE / 2;
  let ink = 0;
  for (const s of shapes) {
    if (s.kind === "line") {
      if (segmentDistance(x, y, s.from[0], s.from[1], s.to[0], s.to[1]) <= half) ink = 3;
    } else if (s.kind === "circle") {
      const d = Math.hypot(x - s.cx, y - s.cy);
      if (Math.abs(d - s.r) <= half) ink = 2;
      else if (d < s.r) ink = 1;
    } else {
      let edge = Infinity;
      const pts = s.points;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [ax, ay] = pts[j] ?? [0, 0];
        const [bx, by] = pts[i] ?? [0, 0];
        edge = Math.min(edge, segmentDistance(x, y, ax, ay, bx, by));
      }
      if (edge <= half) ink = 2;
      else if (insidePolygon(x, y, pts)) ink = 1;
    }
  }
  return ink;
}

/** The coverage mask of a piece type in a SQUARE × SQUARE cell. */
export function computeMask(type: PieceType): Mask {
  const shapes = PIECE_SHAPES[type];
  const n = SQUARE * SQUARE;
  const mask: Mask = { fill: new Uint8Array(n), outline: new Uint8Array(n), detail: new Uint8Array(n) };
  const size = SQUARE * PIECE_SCALE;
  const offset = (SQUARE - size) / 2;
  const unit = 100 / size;
  for (let py = 0; py < SQUARE; py++) {
    for (let px = 0; px < SQUARE; px++) {
      let f = 0;
      let o = 0;
      let d = 0;
      for (let sy = 0; sy < SS; sy++) {
        const y = (py + (sy + 0.5) / SS - offset) * unit;
        if (y < 0 || y > 100) continue;
        for (let sx = 0; sx < SS; sx++) {
          const x = (px + (sx + 0.5) / SS - offset) * unit;
          if (x < 0 || x > 100) continue;
          const ink = paintAt(shapes, x, y);
          if (ink === 1) f++;
          else if (ink === 2) o++;
          else if (ink === 3) d++;
        }
      }
      const i = py * SQUARE + px;
      mask.fill[i] = f;
      mask.outline[i] = o;
      mask.detail[i] = d;
    }
  }
  return mask;
}

