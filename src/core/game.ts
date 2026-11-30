/**
 * A game: the moves played plus a status for the things that aren't moves
 * (draw offers, agreement, resignation, claims). Everything else, including
 * checkmate and automatic draws, follows from replaying the moves.
 */
import { inCheck, legalMoves, makeMove } from "./movegen.js";
import { BISHOP, KING, KNIGHT, other, startPosition, typeOf } from "./position.js";
import type { Color, Move, Position } from "./position.js";
import { toSan } from "./san.js";

/** The status digit of ADR-003. */
export const Status = {
  Playing: 0,
  /** The player who just moved offers a draw. */
  DrawOffered: 1,
  DrawAgreed: 2,
  /** The player to move resigned. */
  Resigned: 3,
  /** The player to move claimed a draw (threefold or 50-move). */
  DrawClaimed: 4,
} as const;
export type Status = (typeof Status)[keyof typeof Status];

export interface Game {
  readonly moves: readonly Move[];
  readonly status: Status;
}

export type ClaimReason = "threefold" | "fifty-move";

export type Result =
  | { readonly kind: "checkmate"; readonly winner: Color }
  | { readonly kind: "resigned"; readonly winner: Color }
  | { readonly kind: "stalemate" }
  | { readonly kind: "insufficient" }
  | { readonly kind: "fivefold" }
  | { readonly kind: "seventy-five" }
  | { readonly kind: "agreed" }
  | { readonly kind: "claimed"; readonly reason: ClaimReason };

/** A game replayed: every position, with the legal moves and SAN along the way. */
export interface Replay {
  /** positions[0] is the start; positions[i + 1] follows moves[i]. */
  readonly positions: readonly Position[];
  readonly moves: readonly Move[];
  readonly san: readonly string[];
  /** Legal moves in the final position. */
  readonly legal: readonly Move[];
  /** How many times the final position has occurred, counting itself. */
  readonly repetitions: number;
}

/**
 * Identifies a position for repetition: same pieces, side to move, castling
 * rights and en passant possibility. The en passant square only counts when
 * a capture onto it is actually legal.
 */
export function positionKey(pos: Position, legal: readonly Move[]): string {
  const epLive = pos.ep >= 0 && legal.some((m) => m.to === pos.ep && typeOf(pos.board[m.from] ?? 0) === 1);
  return `${pos.board.join(",")}|${pos.turn}|${pos.castling}|${epLive ? pos.ep : -1}`;
}

export class IllegalGame extends Error {}

/**
 * Replays moves from the start, building SAN. Throws IllegalGame if a move
 * isn't legal or comes after the game has ended on its own.
 */
export function replay(moves: readonly Move[]): Replay {
  let pos = startPosition();
  let legal = legalMoves(pos);
  const positions = [pos];
  const san: string[] = [];
  const seen = new Map<string, number>([[positionKey(pos, legal), 1]]);
  let repetitions = 1;
  for (const move of moves) {
    if (automaticEnd(pos, legal, repetitions) !== null) throw new IllegalGame("move after the game ended");
    const found = legal.find((m) => m.from === move.from && m.to === move.to
      && (m.promotion ?? 0) === (move.promotion ?? 0));
    if (!found) throw new IllegalGame("illegal move");
    san.push(toSan(pos, found, legal));
    pos = makeMove(pos, found);
    legal = legalMoves(pos);
    positions.push(pos);
    const key = positionKey(pos, legal);
    repetitions = (seen.get(key) ?? 0) + 1;
    seen.set(key, repetitions);
  }
  return { positions, moves, san, legal, repetitions };
}

export const finalPosition = (r: Replay): Position => r.positions[r.positions.length - 1] ?? startPosition();

/** Dead positions we detect: K v K, K+minor v K, and bishops all on one colour. */
export function insufficientMaterial(pos: Position): boolean {
  const others: { type: number; sq: number }[] = [];
  for (let sq = 0; sq < 64; sq++) {
    const p = pos.board[sq] ?? 0;
    if (p !== 0 && typeOf(p) !== KING) others.push({ type: typeOf(p), sq });
  }
  if (others.length === 0) return true;
  if (others.length === 1) return others[0]?.type === KNIGHT || others[0]?.type === BISHOP;
  if (others.every((o) => o.type === BISHOP)) {
    const shade = (sq: number): number => ((sq >> 3) + (sq & 7)) % 2;
    const first = shade(others[0]?.sq ?? 0);
    return others.every((o) => shade(o.sq) === first);
  }
  return false;
}

/** An ending the rules impose without anyone asking, or null. */
export function automaticEnd(pos: Position, legal: readonly Move[], repetitions: number): Result | null {
  if (legal.length === 0) {
    return inCheck(pos) ? { kind: "checkmate", winner: other(pos.turn) } : { kind: "stalemate" };
  }
  if (insufficientMaterial(pos)) return { kind: "insufficient" };
  if (repetitions >= 5) return { kind: "fivefold" };
  if (pos.halfmove >= 150) return { kind: "seventy-five" };
  return null;
}

/** Draws the player to move may claim now. */
export function claimableDraws(r: Replay): ClaimReason[] {
  const out: ClaimReason[] = [];
  if (r.repetitions >= 3) out.push("threefold");
  if (finalPosition(r).halfmove >= 100) out.push("fifty-move");
  return out;
}

/** The game's result, or null while it's still being played. */
export function result(r: Replay, status: Status): Result | null {
  const pos = finalPosition(r);
  const auto = automaticEnd(pos, r.legal, r.repetitions);
  if (auto) return auto;
  switch (status) {
    case Status.DrawAgreed: return { kind: "agreed" };
    case Status.Resigned: return { kind: "resigned", winner: other(pos.turn) };
    case Status.DrawClaimed: {
      const reason = claimableDraws(r)[0];
      return reason ? { kind: "claimed", reason } : null;
    }
    default: return null;
  }
}

/** Can this status stand at the end of this replay? (ADR-003's decoding checks.) */
export function statusFits(r: Replay, status: Status): boolean {
  const pos = finalPosition(r);
  if (automaticEnd(pos, r.legal, r.repetitions) !== null) return status === Status.Playing;
  switch (status) {
    case Status.Playing:
    case Status.Resigned:
      return true;
    case Status.DrawOffered:
    case Status.DrawAgreed:
      return r.moves.length > 0;
    case Status.DrawClaimed:
      return claimableDraws(r).length > 0;
    default:
      return false;
  }
}
