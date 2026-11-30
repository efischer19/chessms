# Playwright smoke tests on desktop and phone

Opened 2026-11-29. Needs: agent
Priority: next
Blocked by: [share-and-actions](share-and-actions.md)

## Why

Unit tests don't catch a broken page.

## Done when

- Playwright (desktop and phone projects, as in patience) plays a short game through two links, offers and accepts a draw, resigns, and checks the `/play` meta tags.
- CI runs it.

## Notes

- 9 tests × 2 projects (desktop 1280×800, phone 390×844 with touch), against `npm run serve`, which runs the Worker's handler: two players trading links through Fool's Mate, a draw offer accepted, resign and take back, promotion via the dialog, a keyboard move, a broken link, the move list, and the `/play` tags and `/play.png`.
- Tests remove `navigator.share` so the page uses its copy fallback, then read the link from the clipboard: the same path a desktop user takes.
- **Bug found and fixed:** a broken link showed the error *and* an empty board, because `.board { display: grid }` beat the `hidden` attribute. `styles.css` now has `[hidden] { display: none !important; }`.
- Each link is opened in a fresh tab, as from a chat. Opening a link in the tab that already shows it counts as a reload and keeps an unsent move pending, which is intended.

Resolved: 2026-11-29, branch `agent/e2e-smoke`: Playwright suite in `e2e/`, run in CI.

## For the reviewer

- **What:** `playwright.config.ts` (as patience's), `e2e/helpers.ts`, `e2e/game.spec.ts`, `e2e/previews.spec.ts`, the CI `e2e` job, and the `[hidden]` fix.
- **Check:** `e2e/helpers.ts:17` (how a sent link is captured), `public/styles.css:30` (the `[hidden]` rule).
- **Tested:** `npm run typecheck`, `npm test`, `npm run e2e`: 18 passed locally in Chrome.
- **On merge:** the Deploy workflow is still skipped until Cloudflare is set up.
- **Left:** accessibility audit; dark-mode toggle (later).
- Manual: none
