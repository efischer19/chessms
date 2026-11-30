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

- Measured: the Opera Game (33 plies) is 30 characters; a 200-ply random game is 147 characters and decodes in about 4 ms in Node.
- Codes must be canonical (no leading zero digit after the version), so each game has exactly one code.
- A code longer than 2048 characters is refused before any work, so a hostile link can't make the Worker replay thousands of plies.

Resolved: 2026-11-29, branch `agent/link-codec`: `src/core/link.ts`, format version `A` as in ADR-003.

## For the reviewer

- **What:** `encodeGame` and `decodeGame`, per ADR-003.
- **Check:** `src/core/link.ts:55`: the packing order (first move least significant after the header). `src/core/link.ts:92`: leftover digits are rejected. `test/link.test.ts:38`: pinned codes; if this test ever fails, the change is wrong, not the test.
- **Tested:** `npm run typecheck`; `npm test`, 22 passing: round trips (castling both ways, en passant, under-promotion, every status), pinned codes, length and speed, and seven kinds of rejection.
- **On merge:** nothing deploys yet.
- **Left:** the board UI.
- Manual: none
