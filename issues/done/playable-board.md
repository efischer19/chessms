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

- The board faces the player whose turn it was when the link was opened, and stays that way after they move.
- An unsent move is written into the address bar at once (`history.replaceState`) and the original link is kept in `history.state`, so a reload still shows the move as unsent, with Take back available.
- Piece shapes live in `src/core/pieces.ts` (polygons, circles and lines in a 100-unit box), so the preview image can draw the same pieces. Our own designs.
- A basic Send (Web Share, else copy) is here because the board is useless without it; draw offers, resigning and claims are the next issue.
- Added `@playwright/test` (pinned, as in patience) now, to drive the page while building it; the e2e suite comes in its own issue.
- Locally, `npm run serve` answers `/play` with the plain app page until the Worker exists.

Resolved: 2026-11-29, branch `agent/playable-board`: the board, tap/drag/keyboard moves, promotion dialog, take back.

## For the reviewer

- **What:** `public/index.html`, `public/styles.css`, `src/ui/board.ts` (grid, input) and `src/main.ts` (state: the link's game plus one pending move). `src/core/describe.ts` has the words (headline, last move, share and preview text).
- **Check:** `src/main.ts:37` (how a reload recovers the unsent move), `src/main.ts:196` (orientation), `src/ui/board.ts:192` (drag versus tap).
- **Tested:** `npm run typecheck`, `npm test`; driven in Chrome with Playwright at 390×844 and 1280×800: tap e2–e4 gives `?g=ABoAI` and "Move 1 · Black to move"; as Black, drag e7–e5, reload (still unsent), take back. No console errors. Screenshots looked right in both orientations.
- **On merge:** nothing deploys yet.
- **Left:** draw/resign/claim, the move list, previews.
- Manual: none
