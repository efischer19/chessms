/**
 * Legal move generation. The ORDER of `legalMoves` is part of the link format
 * (ADR-003): by from-square, then to-square, then promotion piece (knight,
 * bishop, rook, queen). Never change it for an existing link version.
 */
import {
  BISHOP, BLACK, BLACK_KINGSIDE, BLACK_QUEENSIDE, KING, KNIGHT, PAWN, QUEEN, ROOK, WHITE,
  WHITE_KINGSIDE, WHITE_QUEENSIDE, colorOf, other, piece, typeOf,
} from "./position.js";
import type { Color, Move, PieceType, Position } from "./position.js";

function step(sq: number, df: number, dr: number): number {
  const f = (sq & 7) + df;
  const r = (sq >> 3) + dr;
  return f < 0 || f > 7 || r < 0 || r > 7 ? -1 : r * 8 + f;
}

function table(deltas: readonly (readonly [number, number])[]): number[][] {
  return Array.from({ length: 64 }, (_, sq) =>
    deltas.map(([df, dr]) => step(sq, df, dr)).filter((t) => t >= 0));
}

const KNIGHT_TO = table([[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]]);
const KING_TO = table([[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]]);
const ORTHO: readonly (readonly [number, number])[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const DIAG: readonly (readonly [number, number])[] = [[1, 1], [1, -1], [-1, 1], [-1, -1]];

function rays(dirs: readonly (readonly [number, number])[]): number[][][] {
  return Array.from({ length: 64 }, (_, sq) =>
    dirs.map(([df, dr]) => {
      const ray: number[] = [];
      for (let t = step(sq, df, dr); t >= 0; t = step(t, df, dr)) ray.push(t);
      return ray;
    }));
}
const ORTHO_RAYS = rays(ORTHO);
const DIAG_RAYS = rays(DIAG);

/** Is `sq` attacked by any piece of colour `by`? */
export function isAttacked(board: readonly number[], sq: number, by: Color): boolean {
  const back = by === WHITE ? -1 : 1;
  for (const df of [-1, 1]) {
    const from = step(sq, df, back);
    if (from >= 0 && board[from] === piece(by, PAWN)) return true;
  }
  for (const from of KNIGHT_TO[sq] ?? []) if (board[from] === piece(by, KNIGHT)) return true;
  for (const from of KING_TO[sq] ?? []) if (board[from] === piece(by, KING)) return true;
  const slides = (all: number[][] | undefined, a: number, b: number): boolean => {
    for (const ray of all ?? []) {
      for (const t of ray) {
        const p = board[t] ?? 0;
        if (p === 0) continue;
        if (p === piece(by, a as PieceType) || p === piece(by, b as PieceType)) return true;
        break;
      }
    }
    return false;
  };
  return slides(ORTHO_RAYS[sq], ROOK, QUEEN) || slides(DIAG_RAYS[sq], BISHOP, QUEEN);
}

export function kingSquare(board: readonly number[], color: Color): number {
  return board.indexOf(piece(color, KING));
}

/** Is the side `color` in check? */
export function inCheck(pos: Position, color: Color = pos.turn): boolean {
  const k = kingSquare(pos.board, color);
  return k >= 0 && isAttacked(pos.board, k, other(color));
}

const PROMOTIONS: readonly PieceType[] = [KNIGHT, BISHOP, ROOK, QUEEN];

function pseudoMoves(pos: Position): Move[] {
  const { board, turn } = pos;
  const out: Move[] = [];
  const enemy = other(turn);
  const isEnemy = (t: number): boolean => board[t] !== 0 && colorOf(board[t] ?? 0) === enemy;
  for (let from = 0; from < 64; from++) {
    const p = board[from] ?? 0;
    if (p === 0 || colorOf(p) !== turn) continue;
    const type = typeOf(p);
    const add = (to: number): void => {
      if (board[to] === 0 || isEnemy(to)) out.push({ from, to });
    };
    switch (type) {
      case PAWN: {
        const dir = turn === WHITE ? 1 : -1;
        const lastRank = turn === WHITE ? 7 : 0;
        const startRank = turn === WHITE ? 1 : 6;
        const push = (to: number): void => {
          if (to >> 3 === lastRank) for (const promotion of PROMOTIONS) out.push({ from, to, promotion });
          else out.push({ from, to });
        };
        const one = step(from, 0, dir);
        if (one >= 0 && board[one] === 0) {
          push(one);
          const two = step(one, 0, dir);
          if (from >> 3 === startRank && two >= 0 && board[two] === 0) out.push({ from, to: two });
        }
        for (const df of [-1, 1]) {
          const to = step(from, df, dir);
          if (to < 0) continue;
          if (isEnemy(to)) push(to);
          else if (to === pos.ep && board[to] === 0) out.push({ from, to });
        }
        break;
      }
      case KNIGHT:
        for (const to of KNIGHT_TO[from] ?? []) add(to);
        break;
      case KING:
        for (const to of KING_TO[from] ?? []) add(to);
        break;
      default: {
        const all = type === BISHOP ? DIAG_RAYS[from] : type === ROOK ? ORTHO_RAYS[from]
          : [...(ORTHO_RAYS[from] ?? []), ...(DIAG_RAYS[from] ?? [])];
        for (const ray of all ?? []) {
          for (const to of ray) {
            if (board[to] === 0) { out.push({ from, to }); continue; }
            if (isEnemy(to)) out.push({ from, to });
            break;
          }
        }
      }
    }
  }
  // Castling: the king and rook are on their squares, the squares between are
  // empty, and the king doesn't start in, pass through or land on an attacked square.
  const rank = turn === WHITE ? 0 : 56;
  const king = rank + 4;
  const rights = turn === WHITE ? [WHITE_KINGSIDE, WHITE_QUEENSIDE] : [BLACK_KINGSIDE, BLACK_QUEENSIDE];
  if (board[king] === piece(turn, KING) && (pos.castling & ((rights[0] ?? 0) | (rights[1] ?? 0))) !== 0
      && !isAttacked(board, king, enemy)) {
    if ((pos.castling & (rights[0] ?? 0)) !== 0 && board[rank + 7] === piece(turn, ROOK)
        && board[rank + 5] === 0 && board[rank + 6] === 0
        && !isAttacked(board, rank + 5, enemy) && !isAttacked(board, rank + 6, enemy)) {
      out.push({ from: king, to: rank + 6 });
    }
    if ((pos.castling & (rights[1] ?? 0)) !== 0 && board[rank] === piece(turn, ROOK)
        && board[rank + 1] === 0 && board[rank + 2] === 0 && board[rank + 3] === 0
        && !isAttacked(board, rank + 3, enemy) && !isAttacked(board, rank + 2, enemy)) {
      out.push({ from: king, to: rank + 2 });
    }
  }
  return out;
}

/** Castling rights lost when a piece moves from or to each corner/king square. */
const RIGHTS_LOST: ReadonlyMap<number, number> = new Map([
  [0, WHITE_QUEENSIDE], [4, WHITE_KINGSIDE | WHITE_QUEENSIDE], [7, WHITE_KINGSIDE],
  [56, BLACK_QUEENSIDE], [60, BLACK_KINGSIDE | BLACK_QUEENSIDE], [63, BLACK_KINGSIDE],
]);

/** Plays a move without checking it's legal. */
export function makeMove(pos: Position, move: Move): Position {
  const board = pos.board.slice();
  const p = board[move.from] ?? 0;
  const type = typeOf(p);
  let capture = board[move.to] !== 0;
  board[move.to] = move.promotion ? piece(pos.turn, move.promotion) : p;
  board[move.from] = 0;
  let ep = -1;
  if (type === PAWN) {
    if (move.to === pos.ep && (move.to & 7) !== (move.from & 7)) {
      board[move.to + (pos.turn === WHITE ? -8 : 8)] = 0;
      capture = true;
    }
    if (Math.abs(move.to - move.from) === 16) ep = (move.from + move.to) / 2;
  } else if (type === KING && Math.abs(move.to - move.from) === 2) {
    const kingside = move.to > move.from;
    const rookFrom = kingside ? move.from + 3 : move.from - 4;
    const rookTo = kingside ? move.from + 1 : move.from - 1;
    board[rookTo] = board[rookFrom] ?? 0;
    board[rookFrom] = 0;
  }
  const castling = pos.castling & ~((RIGHTS_LOST.get(move.from) ?? 0) | (RIGHTS_LOST.get(move.to) ?? 0));
  return {
    board,
    turn: other(pos.turn),
    castling,
    ep,
    halfmove: type === PAWN || capture ? 0 : pos.halfmove + 1,
    fullmove: pos.turn === BLACK ? pos.fullmove + 1 : pos.fullmove,
  };
}

const moveKey = (m: Move): number => m.from * 512 + m.to * 8 + (m.promotion ?? 0);

/** Every legal move, in the fixed order of ADR-003. */
export function legalMoves(pos: Position): Move[] {
  return pseudoMoves(pos)
    .filter((m) => !inCheck(makeMove(pos, m), pos.turn))
    .sort((a, b) => moveKey(a) - moveKey(b));
}

/** Counts leaf nodes to `depth` plies: the standard check on a move generator. */
export function perft(pos: Position, depth: number): number {
  const moves = legalMoves(pos);
  if (depth <= 1) return depth === 1 ? moves.length : 1;
  let n = 0;
  for (const m of moves) n += perft(makeMove(pos, m), depth - 1);
  return n;
}
