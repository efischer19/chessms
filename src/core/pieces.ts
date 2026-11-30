/**
 * Our own piece designs, as simple geometry in a 100 × 100 box (y down), so
 * the page (SVG) and the preview image (our rasterizer) draw the same pieces.
 * Shapes are painted in order, each filled and outlined; `line`s are drawn in
 * the outline colour on top.
 */
import { BISHOP, KING, KNIGHT, PAWN, QUEEN, ROOK } from "./position.js";
import type { PieceType } from "./position.js";

export type Shape =
  | { readonly kind: "poly"; readonly points: readonly (readonly [number, number])[] }
  | { readonly kind: "circle"; readonly cx: number; readonly cy: number; readonly r: number }
  | { readonly kind: "line"; readonly from: readonly [number, number]; readonly to: readonly [number, number] };

/** Outline width, in the same 100-unit box. */
export const OUTLINE = 3.5;

const poly = (...points: [number, number][]): Shape => ({ kind: "poly", points });
const circle = (cx: number, cy: number, r: number): Shape => ({ kind: "circle", cx, cy, r });
const line = (from: [number, number], to: [number, number]): Shape => ({ kind: "line", from, to });

const BASE = poly([22, 91], [78, 91], [78, 85], [71, 79], [29, 79], [22, 85]);

export const PIECE_SHAPES: Readonly<Record<PieceType, readonly Shape[]>> = {
  [PAWN]: [
    poly([41, 45], [59, 45], [57, 52], [64, 79], [36, 79], [43, 52]),
    circle(50, 33, 13),
    BASE,
  ],
  [ROOK]: [
    poly([34, 38], [66, 38], [66, 72], [70, 79], [30, 79], [34, 72]),
    poly([27, 16], [37, 16], [37, 24], [45, 24], [45, 16], [55, 16], [55, 24], [63, 24], [63, 16], [73, 16],
      [73, 33], [66, 40], [34, 40], [27, 33]),
    BASE,
    line([34, 72], [66, 72]),
  ],
  [KNIGHT]: [
    poly([33, 79], [38, 60], [29, 56], [22, 47], [26, 38], [39, 29], [43, 15], [50, 22], [56, 15], [67, 25],
      [74, 41], [73, 62], [70, 79]),
    BASE,
    circle(50, 33, 3),
    line([60, 30], [66, 52]),
  ],
  [BISHOP]: [
    poly([43, 52], [57, 52], [60, 66], [67, 79], [33, 79], [40, 66]),
    poly([50, 19], [63, 33], [63, 44], [57, 52], [43, 52], [37, 44], [37, 33]),
    circle(50, 13, 6),
    BASE,
    line([55, 30], [47, 41]),
  ],
  [QUEEN]: [
    poly([24, 29], [34, 52], [37, 22], [45, 47], [50, 17], [55, 47], [63, 22], [66, 52], [76, 29], [68, 66],
      [71, 79], [29, 79], [32, 66]),
    circle(24, 27, 5), circle(37, 20, 5), circle(50, 14, 5), circle(63, 20, 5), circle(76, 27, 5),
    BASE,
    line([32, 66], [68, 66]),
  ],
  [KING]: [
    poly([46, 5], [54, 5], [54, 13], [62, 13], [62, 21], [54, 21], [54, 30], [46, 30], [46, 21], [38, 21],
      [38, 13], [46, 13]),
    poly([28, 34], [72, 34], [76, 44], [67, 66], [71, 79], [29, 79], [33, 66], [24, 44]),
    BASE,
    line([33, 66], [67, 66]),
    line([50, 34], [50, 66]),
  ],
};

export const PIECE_NAMES: Readonly<Record<PieceType, string>> = {
  [PAWN]: "pawn", [KNIGHT]: "knight", [BISHOP]: "bishop", [ROOK]: "rook", [QUEEN]: "queen", [KING]: "king",
};
