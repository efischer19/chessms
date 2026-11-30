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

