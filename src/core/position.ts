/**
 * Squares, pieces and positions. Squares are 0–63 with a1 = 0, b1 = 1 … h8 = 63
 * (file = sq & 7, rank = sq >> 3). A piece is a small number: its type in the
 * low three bits and its colour in bit 3; 0 is an empty square.
 */
export type Color = 0 | 1;
export const WHITE: Color = 0;
export const BLACK: Color = 1;

export type PieceType = 1 | 2 | 3 | 4 | 5 | 6;
export const PAWN = 1;
export const KNIGHT = 2;
export const BISHOP = 3;
export const ROOK = 4;
export const QUEEN = 5;
export const KING = 6;

/** Castling rights, as bits. */
export const WHITE_KINGSIDE = 1;
export const WHITE_QUEENSIDE = 2;
export const BLACK_KINGSIDE = 4;
export const BLACK_QUEENSIDE = 8;

export interface Position {
  /** 64 entries; 0 empty, else `type | color << 3`. */
  readonly board: readonly number[];
  readonly turn: Color;
  /** Bits from WHITE_KINGSIDE … BLACK_QUEENSIDE. */
  readonly castling: number;
  /** The square a pawn just skipped over, or -1. */
  readonly ep: number;
  /** Plies since the last capture or pawn move. */
  readonly halfmove: number;
  readonly fullmove: number;
}

export interface Move {
  readonly from: number;
  readonly to: number;
  readonly promotion?: PieceType;
}

export const piece = (color: Color, type: PieceType): number => type | (color << 3);
export const colorOf = (p: number): Color => (p >> 3) as Color;
export const typeOf = (p: number): PieceType => (p & 7) as PieceType;
export const other = (c: Color): Color => (c ^ 1) as Color;

export const fileOf = (sq: number): number => sq & 7;
export const rankOf = (sq: number): number => sq >> 3;
export const square = (file: number, rank: number): number => rank * 8 + file;

const FILES = "abcdefgh";
export const squareName = (sq: number): string => `${FILES[sq & 7]}${(sq >> 3) + 1}`;

/** "e4" → 28; anything else → -1. */
export function parseSquare(name: string): number {
  if (!/^[a-h][1-8]$/.test(name)) return -1;
  return square(FILES.indexOf(name[0] ?? ""), Number(name[1]) - 1);
}

export const sameMove = (a: Move, b: Move): boolean =>
  a.from === b.from && a.to === b.to && (a.promotion ?? 0) === (b.promotion ?? 0);

const BACK_RANK: readonly PieceType[] = [ROOK, KNIGHT, BISHOP, QUEEN, KING, BISHOP, KNIGHT, ROOK];

export function startPosition(): Position {
  const board = new Array<number>(64).fill(0);
  for (let f = 0; f < 8; f++) {
    const back = BACK_RANK[f] ?? ROOK;
    board[square(f, 0)] = piece(WHITE, back);
    board[square(f, 1)] = piece(WHITE, PAWN);
    board[square(f, 6)] = piece(BLACK, PAWN);
    board[square(f, 7)] = piece(BLACK, back);
  }
  return { board, turn: WHITE, castling: 15, ep: -1, halfmove: 0, fullmove: 1 };
}
