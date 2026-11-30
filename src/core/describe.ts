/** Words for a game: headlines, the last move, results, share text and preview titles. */
import { Status, claimableDraws, finalPosition, result } from "./game.js";
import type { Replay, Result } from "./game.js";
import { WHITE, other } from "./position.js";
import type { Color } from "./position.js";

export const colorName = (c: Color): string => (c === WHITE ? "White" : "Black");

/** "White played Nf3", or null before the first move. */
export function lastMoveLine(r: Replay): string | null {
  const n = r.san.length;
  const san = r.san[n - 1];
  if (san === undefined) return null;
  return `${colorName(n % 2 === 1 ? WHITE : other(WHITE))} played ${san}`;
}

/** The number of the move that was just played (1 for both 1. e4 and 1… e5), or 0. */
export function lastMoveNumber(r: Replay): number {
  return Math.ceil(r.san.length / 2);
}

export function resultLine(res: Result): string {
  switch (res.kind) {
    case "checkmate": return `Checkmate. ${colorName(res.winner)} wins.`;
    case "resigned": return `${colorName(other(res.winner))} resigned. ${colorName(res.winner)} wins.`;
    case "stalemate": return "Stalemate. It's a draw.";
    case "insufficient": return "Draw: neither side can checkmate.";
    case "fivefold": return "Draw: the same position five times.";
    case "seventy-five": return "Draw: 75 moves without a capture or pawn move.";
    case "agreed": return "Draw agreed.";
    case "claimed":
      return res.reason === "threefold" ? "Draw claimed: the same position three times."
        : "Draw claimed: 50 moves without a capture or pawn move.";
  }
}

/** "Move 14 · Black to move", or the result once the game is over. */
export function headline(r: Replay, status: Status): string {
  const res = result(r, status);
  if (res) return resultLine(res);
  const pos = finalPosition(r);
  return `Move ${pos.fullmove} · ${colorName(pos.turn)} to move`;
}

/** Preview title: "Move 14: White played Nf3". */
export function previewTitle(r: Replay, status: Status): string {
  const last = lastMoveLine(r);
  const res = result(r, status);
  if (!last) return res ? resultLine(res) : "A new game of chess";
  const title = `Move ${lastMoveNumber(r)}: ${last}`;
  return res ? `${title}. ${resultLine(res)}` : title;
}

/** Preview description: whose turn it is and what's waiting for them. */
export function previewDescription(r: Replay, status: Status): string {
  const res = result(r, status);
  if (res) return "Game over. Tap to replay the game.";
  const turn = colorName(finalPosition(r).turn);
  if (status === Status.DrawOffered) return `${colorName(other(finalPosition(r).turn))} offers a draw. ${turn} to move.`;
  if (r.san.length === 0) return "White to move. Tap to play the first move.";
  const claim = claimableDraws(r).length > 0 ? " A draw can be claimed." : "";
  return `${turn} to move. Tap to play your move.${claim}`;
}

/** The latest move in notation: "12. Nf3" after White, "12. Nf3 Nc6" after Black. */
export function lastMoveNotation(r: Replay): string | null {
  const n = r.san.length;
  if (n === 0) return null;
  const number = lastMoveNumber(r);
  return n % 2 === 1 ? `${number}. ${r.san[n - 1] ?? ""}` : `${number}. ${r.san[n - 2] ?? ""} ${r.san[n - 1] ?? ""}`;
}

/**
 * The text sent along with a link. The first move invites; after that a
 * reply is just the move in notation ("1. e4 e5"), as in correspondence chess.
 */
export function shareText(r: Replay, status: Status): string {
  const res = result(r, status);
  const notation = lastMoveNotation(r);
  if (res) return notation && res.kind === "checkmate" ? `${notation}\n${resultLine(res)}` : resultLine(res);
  if (!notation) return "Let's play chess. Your move.";
  if (r.san.length === 1) return `Let's play chess. ${notation}, your move.`;
  return status === Status.DrawOffered ? `${notation}\nI offer a draw.` : notation;
}
