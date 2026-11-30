# Dark mode toggle

Opened 2026-11-29. Needs: agent
Priority: later

## Why

Follows the system by default; some people want to override it, as in patience.

## Done when

- One tap in the toolbar switches light and dark, kept in `chessms:theme`, applied before first paint.

## Notes

- Patience's toggle, ported: `public/theme.js` applies the saved choice before first paint; `src/ui/theme.ts` toggles to the opposite of what's on screen, and stores nothing when that matches the device (so it follows the device again).
- The board's own colours stay the same in both themes (as in the preview image); only the page around it changes.

Resolved: 2026-11-29, branch `agent/dark-mode-toggle`: sun/moon button at the top right.

## For the reviewer

- **What:** `public/theme.js`, `src/ui/theme.ts`, the button in `index.html`, its CSS, `e2e/theme.spec.ts`.
- **Check:** `src/ui/theme.ts:35` (`toggledTheme`).
- **Tested:** `npm run typecheck`, `npm run e2e` (26 passed: toggle, reload keeps it, toggling back clears storage).
- **On merge:** no deploy yet.
- **Left:** nothing in the agent queue; `cloudflare-setup` (owner) and `voiceover-check` (later, a person).
- Manual: none
