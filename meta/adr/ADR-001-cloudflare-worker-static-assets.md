# ADR-001: One Cloudflare Worker with static assets

Status: Proposed (2026-11-29)

## Context
chessms is a static web app, except for one thing: when a game link is pasted into a chat, the chat app fetches it to build a preview. For the preview to show *this* position ("Move 14: White played Nf3", and a picture of the board), something has to read the link's `?g=` code and answer with matching Open Graph tags and an image. That needs code at the edge, but no storage.

Patience (the maintainer's solitaire app) is served from private S3 behind CloudFront. Doing previews there would mean adding a Lambda, a function URL with OAC and an extra cache behavior. The `eric-fischer.codes` zone is on Cloudflare, and woodwire already deploys a Cloudflare Worker to it from GitHub Actions with Wrangler.

## Decision
- One Cloudflare Worker serves the whole site at `chess.eric-fischer.codes`, attached as a Worker **custom domain** (Cloudflare creates the DNS record and certificate).
- `dist/` is uploaded as the Worker's **static assets**. Requests that match a file are served from them without running the Worker script.
- The script answers only `/play` (the app page, with Open Graph and Twitter tags for the position in `?g=`) and `/play.png` (a PNG of the board). Both are pure functions of the URL, so they're cached at the edge (Cache API, plus long `Cache-Control`).
- The PNG is drawn by our own rasterizer in `src/core/` and compressed with the platform's `CompressionStream`; no image library.
- Deploys run `wrangler deploy` from `.github/workflows/deploy.yml` on push to `main`, using a Cloudflare API token secret. Wrangler is fetched at deploy time, not a project dependency. Until the token and account ID are set, the job is skipped.
- The repo is public on GitHub (MIT).

## Consequences
- No AWS at all: no bucket, distribution, certificate or IAM role. The setup is a scoped API token and two repo settings.
- A different host from patience, so the two deploy docs differ.
- The free Workers plan gives the script about 10 ms of CPU per request. Rendering a board image is the only heavy work; it's kept small (one size, flat colours, cached per link). If it doesn't fit, the options are a smaller image or the paid plan, which is the owner's call.
- Local development runs the same handler in Node (`npm run serve`), since it uses only `Request`, `Response` and `CompressionStream`.
