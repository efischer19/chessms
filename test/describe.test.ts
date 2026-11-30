import { test } from "node:test";
import assert from "node:assert/strict";
import { headline, lastMoveLine, previewDescription, previewTitle, shareText } from "../src/core/describe.js";
import { Status, replay } from "../src/core/game.js";
import { sanMoves } from "./helpers.js";

test("headlines and last moves", () => {
  const start = replay([]);
  assert.equal(headline(start, Status.Playing), "Move 1 · White to move");
  assert.equal(lastMoveLine(start), null);
  const r = replay(sanMoves("e4 e5 Nf3"));
  assert.equal(headline(r, Status.Playing), "Move 2 · Black to move");
  assert.equal(lastMoveLine(r), "White played Nf3");
  assert.equal(previewTitle(r, Status.Playing), "Move 2: White played Nf3");
  assert.equal(previewDescription(r, Status.Playing), "Black to move. Tap to play your move.");
  assert.equal(shareText(r, Status.DrawOffered), "2. Nf3\nI offer a draw.");
  assert.equal(shareText(r, Status.Playing), "2. Nf3");
  assert.equal(shareText(replay(sanMoves("e4 e5")), Status.Playing), "1. e4 e5");
  assert.equal(shareText(replay(sanMoves("e4")), Status.Playing), "Let's play chess. 1. e4, your move.");
  assert.equal(shareText(start, Status.Playing), "Let's play chess. Your move.");
  assert.equal(previewDescription(r, Status.DrawOffered), "White offers a draw. Black to move.");
});

test("results", () => {
  const mate = replay(sanMoves("f3 e5 g4 Qh4#"));
  assert.equal(headline(mate, Status.Playing), "Checkmate. Black wins.");
  assert.equal(previewTitle(mate, Status.Playing), "Move 2: Black played Qh4#. Checkmate. Black wins.");
  assert.equal(shareText(mate, Status.Playing), "2. g4 Qh4#\nCheckmate. Black wins.");
  const r = replay(sanMoves("e4"));
  assert.equal(headline(r, Status.Resigned), "Black resigned. White wins.");
  assert.equal(headline(r, Status.DrawAgreed), "Draw agreed.");
  assert.equal(previewTitle(replay([]), Status.Playing), "A new game of chess");
});
