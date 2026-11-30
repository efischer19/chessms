# Game link codec

Opened 2026-11-29. Needs: agent
Priority: now
Blocked by: [rules-engine](rules-engine.md)

## Why

The link is the game. ADR-003 fixes the format.

## Done when

- `src/core/link.ts`: `encodeGame` and `decodeGame` per ADR-003, version `A`.
- Round-trip tests on real games, including promotions, castling, en passant and every status.
- Rejection tests: bad version, bad characters, index out of range, moves after the end, impossible status, trailing data.
- A test that pins the exact encoding of a few known games, so the format can't drift.

## Notes

