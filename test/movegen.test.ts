import { test } from "node:test";
import assert from "node:assert/strict";
import { parseFen, toFen } from "../src/core/fen.js";
import { legalMoves, makeMove, perft } from "../src/core/movegen.js";
import { startPosition } from "../src/core/position.js";
import { fromSan, toSan } from "../src/core/san.js";

// Reference counts from the Chess Programming Wiki's "Perft Results" page.
const PERFT: [string, string, number[]][] = [
  ["start", "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1", [20, 400, 8902, 197281]],
  ["kiwipete", "r3k2r/p1ppqpb1/bn2pnp1/3PN3/1p2P3/2N2Q1p/PPPBBPPP/R3K2R w KQkq - 0 1", [48, 2039, 97862]],
  ["position 3", "8/2p5/3p4/KP5r/1R3p1k/8/4P1P1/8 w - - 0 1", [14, 191, 2812, 43238, 674624]],
  ["position 4", "r3k2r/Pppp1ppp/1b3nbN/nP6/BBP1P3/q4N2/Pp1P2PP/R2Q1RK1 w kq - 0 1", [6, 264, 9467, 422333]],
  ["position 4 mirrored", "r2q1rk1/pP1p2pp/Q4n2/bbp1p3/Np6/1B3NBn/pPPP1PPP/R3K2R b KQ - 0 1", [6, 264, 9467]],
  ["position 5", "rnbq1k1r/pp1Pbppp/2p5/8/2B5/8/PPP1NnPP/RNBQK2R w KQ - 1 8", [44, 1486, 62379]],
  ["position 6", "r4rk1/1pp1qppp/p1np1n2/2b1p1B1/2B1P1b1/P1NP1N2/1PP1QPPP/R4RK1 w - - 0 10", [46, 2079, 89890]],
];

for (const [name, fen, counts] of PERFT) {
  test(`perft: ${name}`, () => {
    const pos = parseFen(fen);
    assert.ok(pos);
    counts.forEach((n, i) => assert.equal(perft(pos, i + 1), n, `depth ${i + 1}`));
  });
}

test("FEN round-trips", () => {
  for (const [, fen] of PERFT) assert.equal(toFen(parseFen(fen) ?? startPosition()), fen);
  assert.equal(parseFen("nonsense"), null);
  assert.equal(parseFen("8/8/8 w - - 0 1"), null);
});

test("move order is fixed (ADR-003): from-square, to-square, promotion", () => {
  const pos = startPosition();
  const legal = legalMoves(pos);
  assert.deepEqual(legal.map((m) => toSan(pos, m, legal)), [
    "Na3", "Nc3", "Nf3", "Nh3",
    "a3", "a4", "b3", "b4", "c3", "c4", "d3", "d4", "e3", "e4", "f3", "f4", "g3", "g4", "h3", "h4",
  ]);
  const promo = parseFen("8/P6k/8/8/8/8/8/K7 w - - 0 1");
  assert.ok(promo);
  assert.deepEqual(legalMoves(promo).filter((m) => m.from === 48).map((m) => toSan(promo, m)),
    ["a8=N", "a8=B", "a8=R", "a8=Q"]);
});

test("SAN: captures, disambiguation, castling, checks", () => {
  const cases: [string, string, string][] = [
    ["r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1", "O-O", "e1g1"],
    ["r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1", "O-O-O", "e1c1"],
    ["1k6/8/8/8/8/8/4K3/R6R w - - 0 1", "Rhd1", "h1d1"],
    ["1k6/8/8/8/R7/8/8/R3K3 w Q - 0 1", "R1a2", "a1a2"],
    ["k7/8/8/3p4/4P3/8/8/4K3 w - - 0 1", "exd5", "e4d5"],
    ["k7/8/8/3pP3/8/8/8/4K3 w - d6 0 1", "exd6", "e5d6"],
    ["7k/6pp/8/8/8/8/8/R5K1 w - - 0 1", "Ra8#", "a1a8"],
    ["7k/8/8/8/8/8/8/R5K1 w - - 0 1", "Ra7", "a1a7"],
    ["1k6/8/8/8/8/8/8/R5K1 w - - 0 1", "Rb1+", "a1b1"],
    ["k7/8/8/8/8/2N3N1/8/K7 w - - 0 1", "Nce4", "c3e4"],
    ["k7/8/8/2N5/8/2N5/8/K7 w - - 0 1", "N3e4", "c3e4"],
    ["8/8/8/7k/8/Q7/8/Q1Q4K w - - 0 1", "Qa1b2", "a1b2"],
  ];
  for (const [fen, san, uci] of cases) {
    const pos = parseFen(fen);
    assert.ok(pos, fen);
    const m = fromSan(pos, san);
    assert.ok(m, `${san} in ${fen}`);
    const name = (sq: number): string => `${"abcdefgh"[sq & 7]}${(sq >> 3) + 1}`;
    assert.equal(`${name(m.from)}${name(m.to)}`, uci, san);
    assert.equal(toSan(pos, m), san);
  }
});

test("making a move updates castling rights, en passant and clocks", () => {
  let pos = startPosition();
  for (const san of ["e4", "d5", "e5", "f5"]) {
    const m = fromSan(pos, san);
    assert.ok(m);
    pos = makeMove(pos, m);
  }
  assert.equal(toFen(pos), "rnbqkbnr/ppp1p1pp/8/3pPp2/8/8/PPPP1PPP/RNBQKBNR w KQkq f6 0 3");
  const exf6 = fromSan(pos, "exf6");
  assert.ok(exf6);
  assert.equal(toFen(makeMove(pos, exf6)), "rnbqkbnr/ppp1p1pp/5P2/3p4/8/8/PPPP1PPP/RNBQKBNR b KQkq - 0 3");
  const rook = parseFen("r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1");
  assert.ok(rook);
  const rxa8 = fromSan(rook, "Rxa8+");
  assert.ok(rxa8);
  assert.equal(toFen(makeMove(rook, rxa8)), "R3k2r/8/8/8/8/8/8/4K2R b Kk - 0 1");
});
