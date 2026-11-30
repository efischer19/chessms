# Move list and history scrubber

Opened 2026-11-29. Needs: agent
Priority: next
Blocked by: [playable-board](playable-board.md)

## Why

Tapping an old link in the chat is easy. Players should see at a glance where they are and step through the game.

## Done when

- A move list in SAN; tapping a move, or the back and forward buttons and arrow keys, shows that position.
- While viewing an earlier position the board is clearly marked as history and can't be moved on; one tap returns to the latest.
- The page title and header carry the move number, so two tabs are easy to tell apart.

## Notes

- Looking back locks the board, outlines it with a dashed border, and says which ply is shown. ⏭, End or tapping the last move returns.
- Arrow keys, Home and End step through the game anywhere except on the board (where arrows move between squares), in form fields and in dialogs.
- The page title is the headline ("Move 14 · Black to move · chessms"), so tabs from different links are easy to tell apart. There's no way to know from one link that a newer one exists, so "stale link" is shown only as the move number.

Resolved: 2026-11-29, branch `agent/history-scrubber`: move list in SAN with back/forward controls.

## For the reviewer

- **What:** `src/ui/history.ts` (list and controls); `src/main.ts` keeps `viewing` (a ply, or null for the latest) and renders that position read-only.
- **Check:** `src/main.ts:274` (which position is shown), `src/ui/history.ts:53` (where the arrow keys are left alone).
- **Tested:** `npm run typecheck`, `npm test`; with Playwright on the Opera Game link at 390×844: back twice (board locked, "ply 31 of 33"), tap 3. d4, End returns to the latest. No console errors; screenshot checked.
- **On merge:** nothing deploys yet.
- **Left:** previews (board image, Worker), deploy, e2e.
- Manual: none
