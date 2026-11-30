# A playable board

Opened 2026-11-29. Needs: agent
Priority: next
Blocked by: [link-codec](link-codec.md)

## Why

Open a link, see the position, make your move.

## Done when

- The page reads `?g=`, shows the board facing the player to move, with the last move highlighted and a large "Move N · White to move" header.
- Moves by tap-tap, drag (Pointer Events) or keyboard; legal targets shown; promotion picked in a `<dialog>`.
- After moving, the board shows the new position and offers to send it; until it's sent you can take the move back.
- Our own piece designs (SVG), readable at phone size, with accessible names on squares.
- A bad link shows a plain error and a "new game" button, not a broken board.

## Notes

