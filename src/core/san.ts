/** Standard algebraic notation ("Nf3", "exd5", "O-O", "e8=Q#"). */
import { inCheck, legalMoves, makeMove } from "./movegen.js";
import { KING, PAWN, fileOf, rankOf, squareName, typeOf } from "./position.js";
import type { Move, Position } from "./position.js";

const PIECE_LETTERS = ["", "", "N", "B", "R", "Q", "K"];

/** SAN for a legal move. `legal` saves regenerating the move list. */
export function toSan(pos: Position, move: Move, legal: readonly Move[] = legalMoves(pos)): string {
  const p = pos.board[move.from] ?? 0;
  const type = typeOf(p);
  let san: string;
  if (type === KING && Math.abs(move.to - move.from) === 2) {
    san = move.to > move.from ? "O-O" : "O-O-O";
  } else {
    const capture = pos.board[move.to] !== 0 || (type === PAWN && fileOf(move.to) !== fileOf(move.from));
    if (type === PAWN) {
      san = capture ? `${squareName(move.from)[0] ?? ""}x` : "";
    } else {
      san = PIECE_LETTERS[type] ?? "";
      const rivals = legal.filter((m) => m.to === move.to && m.from !== move.from
        && pos.board[m.from] === p);
      if (rivals.length > 0) {
        const name = squareName(move.from);
        if (!rivals.some((m) => fileOf(m.from) === fileOf(move.from))) san += name[0] ?? "";
        else if (!rivals.some((m) => rankOf(m.from) === rankOf(move.from))) san += name[1] ?? "";
        else san += name;
      }
      if (capture) san += "x";
    }
    san += squareName(move.to);
    if (move.promotion) san += `=${PIECE_LETTERS[move.promotion] ?? ""}`;
  }
  const after = makeMove(pos, move);
  if (inCheck(after)) san += legalMoves(after).length === 0 ? "#" : "+";
  return san;
}

/** The legal move a SAN string names, or null. Lenient about +, # and "0-0". */
export function fromSan(pos: Position, text: string): Move | null {
  const want = text.trim().replace(/[+#!?]+$/, "").replaceAll("0", "O");
  const legal = legalMoves(pos);
  for (const m of legal) {
    if (toSan(pos, m, legal).replace(/[+#]$/, "") === want) return m;
  }
  return null;
}

