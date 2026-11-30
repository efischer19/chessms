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

