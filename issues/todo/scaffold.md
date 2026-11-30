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

