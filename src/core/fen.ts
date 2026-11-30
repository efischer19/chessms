/** FEN in and out, for tests and debugging. Links never carry FEN (ADR-003). */
import { BLACK, WHITE, colorOf, parseSquare, piece, squareName, typeOf } from "./position.js";
import type { PieceType, Position } from "./position.js";

const LETTERS = " pnbrqk";

export function toFen(pos: Position): string {
  const rows: string[] = [];
  for (let r = 7; r >= 0; r--) {
    let row = "";
    let empty = 0;
    for (let f = 0; f < 8; f++) {
      const p = pos.board[r * 8 + f] ?? 0;
      if (p === 0) { empty++; continue; }
      if (empty) { row += String(empty); empty = 0; }
      const letter = LETTERS[typeOf(p)] ?? "?";
      row += colorOf(p) === WHITE ? letter.toUpperCase() : letter;
    }
    rows.push(empty ? row + String(empty) : row);
  }
  const castling = ["K", "Q", "k", "q"].filter((_, i) => (pos.castling & (1 << i)) !== 0).join("") || "-";
  const ep = pos.ep >= 0 ? squareName(pos.ep) : "-";
  return `${rows.join("/")} ${pos.turn === WHITE ? "w" : "b"} ${castling} ${ep} ${pos.halfmove} ${pos.fullmove}`;
}

export function parseFen(text: string): Position | null {
  const parts = text.trim().split(/\s+/);
  const [placement, turn, castling = "-", ep = "-", half = "0", full = "1"] = parts;
  if (placement === undefined || (turn !== "w" && turn !== "b")) return null;
  const rows = placement.split("/");
  if (rows.length !== 8) return null;
  const board = new Array<number>(64).fill(0);
  for (let i = 0; i < 8; i++) {
    const r = 7 - i;
    let f = 0;
    for (const ch of rows[i] ?? "") {
      if (/[1-8]/.test(ch)) { f += Number(ch); continue; }
      const type = LETTERS.indexOf(ch.toLowerCase());
      if (type < 1 || f > 7) return null;
      board[r * 8 + f] = piece(ch === ch.toUpperCase() ? WHITE : BLACK, type as PieceType);
      f++;
    }
    if (f !== 8) return null;
  }
  if (!/^(-|K?Q?k?q?)$/.test(castling)) return null;
  let rights = 0;
  ["K", "Q", "k", "q"].forEach((c, i) => { if (castling.includes(c)) rights |= 1 << i; });
  const epSquare = ep === "-" ? -1 : parseSquare(ep);
  if (ep !== "-" && epSquare < 0) return null;
  const halfmove = Number(half);
  const fullmove = Number(full);
  if (!Number.isInteger(halfmove) || !Number.isInteger(fullmove) || halfmove < 0 || fullmove < 1) return null;
  return { board, turn: turn === "w" ? WHITE : BLACK, castling: rights, ep: epSquare, halfmove, fullmove };
}
