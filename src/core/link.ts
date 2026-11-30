/**
 * The game link codec (ADR-003). A game is one BigInt in mixed radix: from the
 * least significant end, the status (base 8), the ply count (base 4096), then
 * each move's index among that ply's legal moves (base = how many there were),
 * first move first. It is written as a version character followed by the
 * number in unpadded base64url, most significant digit first, no leading zeros.
 *
 * Never change this for version "A": every game in progress would change.
 */
import { IllegalGame, Status, replay, statusFits } from "./game.js";
import type { Game, Replay } from "./game.js";
import { legalMoves, makeMove } from "./movegen.js";
import { sameMove, startPosition } from "./position.js";
import type { Move } from "./position.js";

export const LINK_VERSION = "A";
export const MAX_PLIES = 4095;
/** Longer than any real game's code; bounds the work a hostile link can cause. */
export const MAX_CODE_LENGTH = 2048;

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
const STATUS_BASE = 8n;
const PLY_BASE = 4096n;

function toBase64url(n: bigint): string {
  let out = "";
  while (n > 0n) {
    out = (ALPHABET[Number(n & 63n)] ?? "") + out;
    n >>= 6n;
  }
  return out;
}

function fromBase64url(text: string): bigint | null {
  let n = 0n;
  for (const ch of text) {
    const d = ALPHABET.indexOf(ch);
    if (d < 0) return null;
    n = (n << 6n) | BigInt(d);
  }
  return n;
}

/** The code for a game (what goes after `?g=`). Throws IllegalGame for an impossible game. */
export function encodeGame(game: Game): string {
  if (game.moves.length > MAX_PLIES) throw new IllegalGame("game too long");
  const r = replay(game.moves);
  if (!statusFits(r, game.status)) throw new IllegalGame("status doesn't fit the game");
  let n = 0n;
  for (let i = game.moves.length - 1; i >= 0; i--) {
    const pos = r.positions[i] ?? startPosition();
    const legal = legalMoves(pos);
    const move = game.moves[i];
    const index = legal.findIndex((m) => move !== undefined && sameMove(m, move));
    n = n * BigInt(legal.length) + BigInt(index);
  }
  n = (n * PLY_BASE + BigInt(game.moves.length)) * STATUS_BASE + BigInt(game.status);
  return LINK_VERSION + toBase64url(n);
}

export interface Decoded {
  readonly game: Game;
  readonly replay: Replay;
}

export type DecodeError = "empty" | "version" | "characters" | "too-long" | "moves" | "status" | "trailing";

/** Reads a code. Anything that isn't exactly a legal game is rejected, never half-loaded. */
export function decodeGame(code: string): Decoded | { readonly error: DecodeError } {
  if (code.length === 0) return { error: "empty" };
  if (code.length > MAX_CODE_LENGTH) return { error: "too-long" };
  if (code[0] !== LINK_VERSION) return { error: "version" };
  const digits = code.slice(1);
  if (digits.startsWith(ALPHABET[0] ?? "A")) return { error: "characters" }; // leading zero: not canonical
  let n = fromBase64url(digits);
  if (n === null) return { error: "characters" };
  const status = Number(n % STATUS_BASE);
  n /= STATUS_BASE;
  const plies = Number(n % PLY_BASE);
  n /= PLY_BASE;
  const moves: Move[] = [];
  let pos = startPosition();
  for (let i = 0; i < plies; i++) {
    const legal = legalMoves(pos);
    if (legal.length === 0) return { error: "moves" };
    const move = legal[Number(n % BigInt(legal.length))];
    n /= BigInt(legal.length);
    if (!move) return { error: "moves" };
    moves.push(move);
    pos = makeMove(pos, move);
  }
  if (n !== 0n) return { error: "trailing" };
  let r: Replay;
  try {
    r = replay(moves); // rejects moves after a game that ended on its own
  } catch {
    return { error: "moves" };
  }
  if (status > Status.DrawClaimed || !statusFits(r, status as Status)) return { error: "status" };
  return { game: { moves, status: status as Status }, replay: r };
}

/** The code from a page's query string (`?g=…`), or null if there isn't one. */
export function codeFromSearch(search: string): string | null {
  return new URLSearchParams(search).get("g");
}
