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

