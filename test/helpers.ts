import { fromSan } from "../src/core/san.js";
import { makeMove } from "../src/core/movegen.js";
import { startPosition } from "../src/core/position.js";
import type { Move } from "../src/core/position.js";

/** Moves for a game given in SAN ("e4 e5 Nf3"). Throws on a bad move. */
export function sanMoves(text: string): Move[] {
  let pos = startPosition();
  const out: Move[] = [];
  for (const token of text.split(/\s+/).filter((t) => t && !/^\d+\.+$/.test(t))) {
    const m = fromSan(pos, token);
    if (!m) throw new Error(`bad move ${token}`);
    out.push(m);
    pos = makeMove(pos, m);
  }
  return out;
}
