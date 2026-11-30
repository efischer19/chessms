# ADR-002: Vanilla web platform, TypeScript via tsc, no runtime dependencies

Status: Accepted (2026-11-29)

## Context
Same reasoning as patience's ADR-002: the maintainer wants few or no dependencies and prefers [Modern Web Guidance](https://github.com/GoogleChrome/modern-web-guidance-src) over older habits. A chessboard is 64 squares and a few controls; today's platform (`<dialog>`, Pointer Events, the Web Share API, `light-dark()`) covers what a framework was used for. The Worker needs only `fetch`-style `Request` and `Response`.

## Decision
- Strict TypeScript, compiled by `tsc` straight to ES modules. The browser loads them as-is, and Wrangler bundles the Worker's entry from the same output. No bundler of our own, no UI framework.
- **No runtime dependencies.** Dev dependencies: `typescript`, `@types/node` for the tests, `@playwright/test` for E2E. Wrangler runs only in the deploy workflow, through `npx`.
- Unit tests with `node:test` against the compiled output, instead of Vitest.
- Data from links and storage is checked by small hand-written guards in `src/core/`, instead of Zod.
- Look up UI patterns in Modern Web Guidance before writing them. Browser support: Baseline widely available freely; newly available only feature-detected, with a fallback of 20 lines or fewer and no polyfills.
- No service worker and no install prompt: games are opened from chat links into ordinary browser tabs.

## Consequences
- `npm ci` installs three packages, all for development.
- The rules engine, move generator and PNG encoder are ours to write and test. Perft counts against published reference positions are the check on the move generator.
