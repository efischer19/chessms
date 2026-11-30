# Send move, draw offers and resigning

Opened 2026-11-29. Needs: agent
Priority: next
Blocked by: [playable-board](playable-board.md)

## Why

The share loop is the product: two taps back to the chat.

## Done when

- "Send move" calls `navigator.share` with the new `/play?g=` link and a short text; where that's missing or fails, copy to the clipboard with visible confirmation.
- Offer a draw along with your move; accept or decline an offer (declining means making a move); resign; claim a draw when threefold or 50-move applies. Each encoded in the status digit.
- A finished game shows the result and why, and offers a rematch link.

## Notes

- One pending action at a time: a move (optionally with a draw offer), resigning, accepting an offer, or claiming a draw. Each can be taken back until sent, and survives a reload of the tab.
- Declining an offer is just making a move: the offer isn't carried forward.
- Rematch: "Start a new game" goes to `/`. Without identities a rematch link is the same thing as a new game, so there's no separate button.
- Share: `navigator.share` when it exists and accepts the data; if the share sheet is closed, nothing more happens; any other failure (or no Web Share, as on most desktops) copies "text + link" and says so in a status bubble next to the button (MWG copy-button pattern).

Resolved: 2026-11-29, branch `agent/share-and-actions`: draw offers, accepting, claiming, resigning, and the send loop.

## For the reviewer

- **What:** `src/main.ts` grows from "one pending move" to four pending actions; a resign confirmation `<dialog>`; `test/describe.test.ts` covers the wording.
- **Check:** `src/main.ts:15` (the pending kinds), `src/main.ts:62` (recovering a pending action on reload), `src/main.ts:137` (share, then copy).
- **Tested:** `npm run typecheck`, `npm test` (24 passing); in Chrome with Playwright: e4 with a draw offer, copied link `?g=ABoAJ`, opened in a new tab shows the offer, accepted (`?g=ABoAK`, "Draw agreed."), taken back, resigned via the dialog ("Black resigned. White wins."). No console errors.
- **On merge:** nothing deploys yet.
- **Left:** move list; previews; e2e.
- Manual: none
