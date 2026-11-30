# Deploy workflow

Opened 2026-11-29. Needs: agent
Priority: next
Blocked by: [worker-previews](worker-previews.md)

## Why

Merging to `main` should put the site live.

## Done when

- `.github/workflows/deploy.yml`: on push to `main`, test, build and `wrangler deploy`; skipped until the token and account ID are set.
- A smoke test after deploy fetches `/`, `/play?g=A` and `/play.png?g=A`.
- `docs/deployment.md` has the owner's steps.

## Notes

