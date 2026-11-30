# Worker: /play and /play.png

Opened 2026-11-29. Needs: agent
Priority: next
Blocked by: [board-image](board-image.md), [link-codec](link-codec.md)

## Why

Per-position previews are the reason for the Worker (ADR-001).

## Done when

- `src/worker/`: a `fetch` handler. `/play?g=` returns the app page with `og:title` ("Move 14: White played Nf3"), `og:description`, `og:image` and Twitter card tags; `/play.png?g=` returns the PNG. Bad codes get a generic preview, not an error page.
- Responses are cached at the edge and carry long `Cache-Control`.
- `npm run serve` runs the same handler, and tests call it directly.
- `wrangler.jsonc` with static assets from `dist/`.

## Notes

- Static files are matched first (Workers Static Assets), so the script runs only for `/play`, `/play.png` and misses. `/play` is `index.html` with the block between `<!--og-->` and `<!--/og-->` replaced and the `<title>` set. `index.html` carries generic tags in that block, so a bare `/` link unfurls too.
- Edge cache: `caches.default`, keyed by path, `g` and the build ID (other query parameters such as tracking tags are dropped), so a deploy starts a fresh cache. `/play.png` is `immutable` for browsers; `/play` has `max-age=300`.
- A bad code: `/play` still serves the page (which shows its own error) with generic tags; `/play.png` gives 404.
- `public/.assetsignore` keeps `worker/` and source maps out of the static assets.
- Logs are one JSON line per render: path, status, ms.
- `npm run serve` now imports `dist/worker/index.js` and gives it an `ASSETS` shim that reads `dist/`, so local play matches production apart from the cache.
- Not verified until deploy: Wrangler's bundling of `dist/worker/index.js` (plain ES modules, no Node APIs), and the timing on real Workers.

Resolved: 2026-11-29, branch `agent/worker-previews`: `src/worker/index.ts`, `wrangler.jsonc`, the local server runs the Worker.

## For the reviewer

- **What:** the Worker, its config, and the local server reworked to run it.
- **Check:** `src/worker/index.ts:44` (tags, escaping, the generic fallback), `src/worker/index.ts:102` (cache key), `wrangler.jsonc:9` (assets).
- **Tested:** `npm run typecheck`; `npm test`, 31 passing (4 Worker tests: tags, an escaped bad code, PNG, fall-through); curl against `npm run serve` (`/`, `/play`, `/play.png`, a bad code, `/worker/index.js` hidden); the earlier Playwright flows rerun through `/play`.
- **On merge:** nothing deploys yet (no deploy workflow).
- **Left:** deploy workflow and the owner's Cloudflare setup.
- Manual: none
