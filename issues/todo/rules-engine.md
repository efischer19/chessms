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

