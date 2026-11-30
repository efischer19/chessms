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

- Same shape as patience's deploy (test, build, deploy, smoke test, skipped until configured), with `cloudflare/wrangler-action@v4` in place of S3 and CloudFront, as woodwire does. Wrangler's version is whatever the action installs; it isn't a project dependency (ADR-002).
- The smoke test checks `/`, `/play` and `/play.png` (status and content type), and that `/play` carries the right `og:title`.
- `cloudflare-setup` is now `Priority: now`: it's the only thing left before the site is live. I promoted it because it's the owner's own step, which the bootstrap queue already planned.
- Checked locally with Wrangler 4.169.1 (fetched by `npx`, not installed): `wrangler deploy --dry-run` bundles the Worker to 152 KiB (15 KiB gzipped) and reads 40 asset files. `wrangler dev --local` (workerd, the Workers runtime) serves `/`, `/play` and `/play.png` correctly and hides `worker/` and `*.map`. Image renders took 11–12 ms there by wall clock, which is close to the free plan's 10 ms CPU limit: see the note in `cloudflare-setup`.

Resolved: 2026-11-29, branch `agent/deploy-workflow`: `.github/workflows/deploy.yml` and `docs/deployment.md`.

## For the reviewer

- **What:** the deploy workflow and the owner's setup steps.
- **Check:** `.github/workflows/deploy.yml:22` (the skip condition), `.github/workflows/deploy.yml:35` (Wrangler), `docs/deployment.md` step 4 (the fallback if the token can't attach the custom domain).
- **Tested:** YAML reviewed by hand; the smoke-test script run against `npm run serve` locally (all three checks and the `og:title` grep pass). The deploy itself can't run until step 2's settings exist.
- **On merge:** the Deploy workflow runs and is skipped (no `CLOUDFLARE_ACCOUNT_ID` yet).
- **Left:** `cloudflare-setup` (owner), e2e suite, accessibility audit.
- Manual: updated (`docs/deployment.md`)
