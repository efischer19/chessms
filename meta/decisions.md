# Decision index

One line per decision in `meta/adr/`. They are history: read one only when a task touches it.

| ADR | Status | Summary |
| :--- | :--- | :--- |
| [ADR-001](adr/ADR-001-cloudflare-worker-static-assets.md) | Proposed | One Cloudflare Worker at `chess.eric-fischer.codes`: `dist/` as static assets, plus `/play` and `/play.png` for per-position link previews. Deployed with Wrangler from GitHub Actions. |
| [ADR-002](adr/ADR-002-vanilla-platform-stack.md) | Accepted | Strict TypeScript compiled by `tsc`; no bundler, no framework, no runtime dependencies; `node:test`; no service worker. |
| [ADR-003](adr/ADR-003-move-index-link-codec.md) | Accepted | A game is the index of each move in a fixed-order legal-move list, packed mixed-radix into one BigInt, written as versioned unpadded base64url. |
