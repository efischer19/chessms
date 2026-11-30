import { test } from "node:test";
import assert from "node:assert/strict";
import { IllegalGame, Status, claimableDraws, insufficientMaterial, replay, result, statusFits } from "../src/core/game.js";
import { parseFen } from "../src/core/fen.js";
import { BLACK, WHITE } from "../src/core/position.js";
import { sanMoves } from "./helpers.js";

test("fool's mate is checkmate, and nothing can follow it", () => {
  const moves = sanMoves("f3 e5 g4 Qh4#");
  const r = replay(moves);
  assert.deepEqual(r.san, ["f3", "e5", "g4", "Qh4#"]);
  assert.deepEqual(result(r, Status.Playing), { kind: "checkmate", winner: BLACK });
  assert.equal(statusFits(r, Status.Resigned), false);
  assert.throws(() => replay([...moves, { from: 12, to: 28 }]), IllegalGame);
});

test("stalemate", () => {
  // Sam Loyd's ten-move stalemate.
  const r = replay(sanMoves("e3 a5 Qh5 Ra6 Qxa5 h5 h4 Rah6 Qxc7 f6 Qxd7+ Kf7 Qxb7 Qd3 Qxb8 Qh7 Qxc8 Kg6 Qe6"));
  assert.deepEqual(result(r, Status.Playing), { kind: "stalemate" });
});

test("threefold repetition is claimable; fivefold ends the game", () => {
  const shuffle = "Nf3 Nf6 Ng1 Ng8";
  let r = replay(sanMoves(`${shuffle} ${shuffle}`));
  assert.equal(r.repetitions, 3);
  assert.deepEqual(claimableDraws(r), ["threefold"]);
  assert.equal(result(r, Status.Playing), null);
  assert.deepEqual(result(r, Status.DrawClaimed), { kind: "claimed", reason: "threefold" });
  r = replay(sanMoves(`${shuffle} ${shuffle} ${shuffle} ${shuffle}`));
  assert.deepEqual(result(r, Status.Playing), { kind: "fivefold" });
  assert.throws(() => replay([...r.moves, ...sanMoves("Nf3")]), IllegalGame);
});

test("a claim needs grounds; offers need a move", () => {
  const empty = replay([]);
  assert.equal(statusFits(empty, Status.DrawClaimed), false);
  assert.equal(statusFits(empty, Status.DrawOffered), false);
  assert.equal(statusFits(empty, Status.Resigned), true);
  assert.deepEqual(result(empty, Status.Resigned), { kind: "resigned", winner: BLACK });
  const one = replay(sanMoves("e4"));
  assert.equal(statusFits(one, Status.DrawOffered), true);
  assert.deepEqual(result(one, Status.DrawAgreed), { kind: "agreed" });
  assert.deepEqual(result(replay(sanMoves("e4 e5")), Status.Resigned), { kind: "resigned", winner: BLACK });
  assert.deepEqual(result(one, Status.Resigned), { kind: "resigned", winner: WHITE });
});

test("insufficient material", () => {
  const cases: [string, boolean][] = [
    ["8/8/8/4k3/8/8/8/4K3 w - - 0 1", true],
    ["8/8/8/4k3/8/8/8/4KN2 w - - 0 1", true],
    ["8/8/8/4k3/8/8/8/4KB2 w - - 0 1", true],
    ["8/8/8/1b2k3/8/8/8/4KB2 w - - 0 1", true],
    ["8/8/8/2b1k3/8/8/8/4KB2 w - - 0 1", false],
    ["8/8/8/4k3/8/8/8/3NKN2 w - - 0 1", false],
    ["8/8/8/4k3/8/8/4P3/4K3 w - - 0 1", false],
  ];
  for (const [fen, dead] of cases) {
    const pos = parseFen(fen);
    assert.ok(pos);
    assert.equal(insufficientMaterial(pos), dead, fen);
  }
  // A capture down to bare kings ends the game there.
  const r = replay(sanMoves("e4 d5 exd5 Qxd5 Nc3 Qxg2 Bxg2 e5 Bxb7 Bxb7"));
  assert.equal(result(r, Status.Playing), null);
});
