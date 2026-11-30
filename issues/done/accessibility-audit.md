# Accessibility audit

Opened 2026-11-29. Needs: agent
Priority: next
Blocked by: [e2e-smoke](e2e-smoke.md)

## Why

Every move should be possible by keyboard and screen reader.

## Done when

- Keyboard-only play works end to end; focus is visible and kept sensibly after a move.
- Squares and pieces have accessible names; moves are announced in a live region.
- Contrast meets WCAG AA in light and dark; reduced motion is respected.

## Notes

Findings and fixes (2026-11-29):

- **Contrast:** every text colour measured against its background. All met AA except the board coordinates (2.8:1 both ways), which are now 6.1:1 on light squares and 4.9:1 on dark. Muted text is 5.6:1 light and 7.4:1 dark; buttons 7.4:1 or better. Piece outlines are 14.7:1 against light squares. Dark mode was checked by eye on a phone screenshot.
- **Double announcements:** the headline had `aria-live` and the status region also announced each move. Removed from the headline.
- **Selection was silent:** choosing a piece now announces "white knight on g1 selected: 2 moves. Choose a square." Clearing a selection (Escape, or tapping elsewhere) is announced too. Target squares already said "can move here".
- **Focus:** after a move or any other action, focus goes to Send; after Take back, back to the board. Dialogs follow MWG: native `<dialog>`, `autofocus` on the safe choice ("Keep playing"), Escape closes them.
- **Locked board:** the grid now carries `aria-readonly` while a move is pending, the game is over, or you're looking back.
- Already fine: one tab stop for the board (roving tabindex); arrows follow the board as seen (flipped for Black); squares are named "e8, black king, in check"; reduced motion turns off the one transition.
- Not done: testing with a real screen reader. That needs a person, and the `voiceover-check` issue is filed as `later`.

Resolved: 2026-11-29, branch `agent/accessibility-audit`: contrast, announcements, focus and read-only state fixed; a keyboard-only e2e test.

## For the reviewer

- **What:** small fixes across `styles.css`, `index.html`, `board.ts` and `main.ts`, plus `e2e/accessibility.spec.ts`.
- **Check:** `public/styles.css:78` (coordinate colours), `src/ui/board.ts:` (selection announcement), `src/main.ts:141` (focus after actions).
- **Tested:** `npm run typecheck`, `npm test`, `npm run e2e` (24 passed, including keyboard-only select, move, send, take back with focus checks).
- **On merge:** still no deploy until Cloudflare is set up.
- **Left:** `voiceover-check` (later, needs a person), `dark-mode-toggle` (later).
- Manual: none
