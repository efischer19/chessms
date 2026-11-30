# Scaffold the build, tests and CI

Opened 2026-11-29. Needs: agent
Priority: now

## Why

Nothing builds yet. Every later issue needs `npm run build`, `npm test` and a CI check.

## Done when

- `package.json` with `build`, `typecheck`, `test`, `serve` scripts; `typescript` and `@types/node` the only dev dependencies.
- Strict `tsconfig.json` compiles `src/` to `dist/`; a test config compiles `src/core` (no DOM lib) and `test/` to `dist-test/`.
- `scripts/build.mjs` copies `public/` into `dist/`; `scripts/serve.mjs` serves it locally (standard library only).
- `.github/workflows/ci.yml` runs typecheck, test and build on PRs and `main`.
- A placeholder page loads `main.js`.

## Notes

- Same toolchain as patience, minus the service worker and manifest stamping (ADR-002: no service worker).
- `tsconfig.test.json` compiles `src/core` and `src/worker` without the DOM lib, so a DOM call there fails the typecheck.

Resolved: 2026-11-29, branch `agent/scaffold`: tsc build, node:test, local server, CI.

## For the reviewer

- **What:** the toolchain. `tsc` compiles `src/` to `dist/`, `scripts/build.mjs` copies `public/` in and stamps `__BUILD_ID__`, `scripts/serve.mjs` serves `dist/`, and CI runs typecheck, test and build.
- **Check:** `tsconfig.test.json:4`: core and worker compile without the DOM lib. `scripts/serve.mjs:24`: the path-traversal guard.
- **Tested:** `npm run typecheck`, `npm test` (1 passing), `npm run build`; curl against `npm run serve`: 200 for `/` and `/main.js`, 404 for `/../package.json`.
- **On merge:** nothing deploys yet (no deploy workflow). CI runs on `main`.
- **Left:** everything after scaffold.
- Manual: none
