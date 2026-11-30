# Board image for link previews

Opened 2026-11-29. Needs: agent
Priority: next
Blocked by: [rules-engine](rules-engine.md)

## Why

Chat apps show a picture of the board only if `og:image` is a PNG or JPEG; most don't render SVG.

## Done when

- `src/core/`: a small rasterizer and PNG encoder (`CompressionStream` for deflate) that draws a position, with the last move highlighted, in our own piece designs.
- Rendering one image takes a few milliseconds in Node; a test checks the PNG is valid and the time is reasonable.

## Notes

- 1200 × 630 (the usual Open Graph size), the board of 72 px squares in the middle on the page's dark teal, seen from the side to move. Last move tinted amber, a checked king red, as on the page.
- **Speed**, measured in Node 26 on the dev Mac: the first version rasterized pieces per process (250 ms) and built the palette with a `Map` per pixel (about 20 ms). Now the piece masks are precomputed into `src/core/piece-masks.ts` (125 KB), and pixels are composited straight into palette indices through a lookup table. Warm: about 2 ms to composite and 7 ms in total with deflate. The first call in a process takes about 25 ms while the deflate machinery warms up. The PNG is about 15 KB, with 122 colours.
- `piece-masks.ts` is generated. `test/image.test.ts` recomputes it from `pieces.ts` and fails if they differ; `UPDATE_MASKS=1 npm test` rewrites it.
- No text in the image (no font rasterizer): the words go in `og:title` and `og:description`.

Resolved: 2026-11-29, branch `agent/board-image`: `renderBoardPng` in `src/core/image.ts`.

## For the reviewer

- **What:** `src/core/raster.ts` (exact, slow rasterizer: painter's order with fill, outline and detail), `src/core/image.ts` (fast compositing and the PNG writer), `src/core/piece-masks.ts` (generated).
- **Check:** `src/core/raster.ts:42` (how a subsample is painted), `src/core/image.ts:97` (colour lookup and palette), `test/image.test.ts:26` (the drift check for generated masks).
- **Tested:** `npm run typecheck`; `npm test`, 27 passing: PNG chunks and CRCs, a 2×2 image inflated back to its indices, size, timing and orientation. I looked at the Opera Game's final position (Black's view, Rd8# highlighted, king in check red) and it was right.
- **On merge:** nothing deploys yet.
- **Left:** the Worker that serves it.
- Manual: none
