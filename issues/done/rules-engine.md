# Chess rules engine with perft tests

Opened 2026-11-29. Needs: agent
Priority: now
Blocked by: [scaffold](scaffold.md)

## Why

Everything rests on generating exactly the legal moves, in a fixed order (ADR-003).

## Done when

- `src/core/`: position, legal move generation (castling, en passant, promotion, pins, checks), make-move, SAN, FEN in and out.
- Game state: checkmate, stalemate, insufficient material, fivefold repetition and the 75-move rule end the game; threefold and the 50-move rule are claimable.
- Perft counts match the published values for the start position and the standard tricky positions (Kiwipete and others) to a depth that runs in a few seconds.
- Move order is the one ADR-003 fixes, with a test that pins it.

## Notes

- Board as 64 small numbers (type in the low bits, colour in bit 3), a1 = 0. Legal moves are pseudo-legal moves filtered by "own king not in check after", then sorted into ADR-003's order. Fast enough: every perft test together runs in well under a second.
- Repetition compares pieces, side to move, castling rights and the en passant square only when an en passant capture is actually legal (FIDE 9.2.3).
- "Dead position" is detected only for the usual material cases (K v K, K+minor v K, bishops all on one colour), not for blocked pawn chains.
- Taken out: the placeholder `src/core/version.ts` from scaffold. The version character moves into the codec.

Resolved: 2026-11-29, branch `agent/rules-engine`: move generator, SAN, FEN, game endings; perft matches the reference positions.

## For the reviewer

- **What:** `src/core/` rules: `position.ts` (types), `movegen.ts` (legal moves, make-move, perft), `san.ts`, `fen.ts`, `game.ts` (replay, endings, claims, which statuses can stand).
- **Check:** `src/core/movegen.ts:194`: the sort that fixes the move order every link depends on, pinned by `test/movegen.test.ts:33`. `src/core/game.ts:58`: the repetition key. `src/core/game.ts:147` `statusFits`: what the codec will accept.
- **Tested:** `npm run typecheck`; `npm test`, 17 passing, including perft for the start position (depth 4), Kiwipete (3), CPW positions 3 (5), 4 (4), 4 mirrored, 5 and 6 (3).
- **On merge:** nothing deploys yet.
- **Left:** link codec next.
- Manual: none
