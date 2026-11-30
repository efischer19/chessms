import { test } from "node:test";
import assert from "node:assert/strict";
import { Status, replay, result } from "../src/core/game.js";
import { legalMoves, makeMove } from "../src/core/movegen.js";
import { startPosition } from "../src/core/position.js";
import type { Move } from "../src/core/position.js";
import type { Game } from "../src/core/game.js";
import { MAX_CODE_LENGTH, decodeGame, encodeGame } from "../src/core/link.js";
import { sanMoves } from "./helpers.js";

const decoded = (code: string): Game => {
  const d = decodeGame(code);
  if ("error" in d) throw new Error(`${code}: ${d.error}`);
  return d.game;
};

// The Opera Game, Morphy v. the Duke of Brunswick and Count Isouard, 1858.
const OPERA = "e4 e5 Nf3 d6 d4 Bg4 dxe5 Bxf3 Qxf3 dxe5 Bc4 Nf6 Qb3 Qe7 Nc3 c6 Bg5 b5 Nxb5 cxb5 Bxb5+ Nbd7 O-O-O Rd8 Rxd7 Rxd7 Rd1 Qe6 Bxd7+ Nxd7 Qb8+ Nxb8 Rd8#";
const QUIRKS = "e4 d5 e5 f5 exf6 Nc6 fxg7 Be6 gxh8=N Qd6 Nf3 O-O-O Be2 Kb8 O-O"; // en passant, under-promotion, castling

test("round trip: real games, every status", () => {
  const games: Game[] = [
    { moves: [], status: Status.Playing },
    { moves: [], status: Status.Resigned },
    { moves: sanMoves("e4"), status: Status.DrawOffered },
    { moves: sanMoves("e4 e5"), status: Status.DrawAgreed },
    { moves: sanMoves(OPERA), status: Status.Playing },
    { moves: sanMoves(QUIRKS), status: Status.Resigned },
    { moves: sanMoves("Nf3 Nf6 Ng1 Ng8 Nf3 Nf6 Ng1 Ng8"), status: Status.DrawClaimed },
  ];
  for (const game of games) {
    const code = encodeGame(game);
    assert.match(code, /^A[A-Za-z0-9_-]*$/);
    assert.deepEqual(decoded(code), game);
  }
});

test("pinned encodings: the format must never drift", () => {
  assert.equal(encodeGame({ moves: [], status: Status.Playing }), "A");
  assert.equal(encodeGame({ moves: sanMoves("e4"), status: Status.Playing }), "ABoAI");
  assert.equal(encodeGame({ moves: sanMoves(OPERA), status: Status.Playing }), "AC8Vtp9jVFD8cDfvp8Abv7eBNh3oEI");
});

test("links are short, and fast to read", () => {
  const code = encodeGame({ moves: sanMoves(OPERA), status: Status.Playing });
  assert.ok(code.length < 40, `${code.length} characters for 33 plies`);
  // 200 plies of seeded random legal moves (stopping early if the game ends).
  let seed = 42;
  const rand = (n: number): number => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; };
  const moves: Move[] = [];
  let pos = startPosition();
  for (let i = 0; i < 200; i++) {
    const legal = legalMoves(pos);
    const r = replay(moves);
    if (legal.length === 0 || result(r, Status.Playing)) break;
    const m = legal[rand(legal.length)];
    if (!m) break;
    moves.push(m);
    pos = makeMove(pos, m);
  }
  const long = encodeGame({ moves, status: Status.Playing });
  const started = performance.now();
  assert.deepEqual(decoded(long).moves, moves);
  const ms = performance.now() - started;
  assert.ok(long.length < 1.1 * moves.length, `${long.length} characters for ${moves.length} plies`);
  assert.ok(ms < 500, `decoding took ${ms} ms`);
});

test("rejects anything that isn't exactly a legal game", () => {
  const opera = encodeGame({ moves: sanMoves(OPERA), status: Status.Playing });
  const bad: [string, string][] = [
    ["", "empty"],
    ["B", "version"],
    ["AAB", "characters"],
    ["A+/=", "characters"],
    ["A" + "_".repeat(MAX_CODE_LENGTH), "too-long"],
    // 1. e4, with a leftover digit above the move: (13 + 20) instead of 13.
    [fromNumber((33n * 4096n + 1n) * 8n), "trailing"],
    // The Opera Game ends in mate; a claim, an offer or resignation can't follow it.
    [encodeWithStatus(opera, Status.DrawOffered), "status"],
    // Status 5–7 are reserved.
    ["AF", "status"],
    // A claim with no grounds.
    ["AE", "status"],
  ];
  for (const [code, error] of bad) {
    const d = decodeGame(code);
    assert.ok("error" in d, code);
    assert.equal(d.error, error, code);
  }
});

test("a game can't continue past mate or a fivefold repetition", () => {
  // Fool's mate, and one ply more: no legal moves to index into.
  const mate = encodeGame({ moves: sanMoves("f3 e5 g4 Qh4#"), status: Status.Playing });
  assert.equal(errorOf(bumpPlies(mate, 1)), "moves");
  const shuffle = "Nf3 Nf6 Ng1 Ng8 ";
  const five = encodeGame({ moves: sanMoves(shuffle.repeat(4)), status: Status.Playing });
  assert.equal(errorOf(bumpPlies(five, 1)), "moves");
  assert.throws(() => encodeGame({ moves: sanMoves(shuffle.repeat(4) + "Nf3"), status: Status.Playing }));
});

const ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_";
function toNumber(code: string): bigint {
  let n = 0n;
  for (const ch of code.slice(1)) n = (n << 6n) | BigInt(ALPHABET.indexOf(ch));
  return n;
}
function fromNumber(n: bigint): string {
  let out = "";
  for (; n > 0n; n >>= 6n) out = (ALPHABET[Number(n & 63n)] ?? "") + out;
  return "A" + out;
}
function encodeWithStatus(code: string, status: number): string {
  const n = toNumber(code);
  return fromNumber(n - (n % 8n) + BigInt(status));
}
function bumpPlies(code: string, extra: number): string {
  return fromNumber(toNumber(code) + BigInt(extra) * 8n);
}
function errorOf(code: string): string | undefined {
  const d = decodeGame(code);
  return "error" in d ? d.error : undefined;
}
