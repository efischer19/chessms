# Cloudflare setup for chess.eric-fischer.codes

Opened 2026-11-29. Needs: you
Priority: now
Resolved: 2026-11-30, first deploy live at https://chess.eric-fischer.codes; owner confirmed the chat preview on their phone.
Blocked by: [deploy-workflow](../done/deploy-workflow.md)

## Why

Only the owner can create the API token and set the repo's secret and variables.

## Done when

- The steps in `docs/deployment.md` are done.
- A deploy from `main` succeeds, and https://chess.eric-fischer.codes loads.
- Pasting a game link into a chat app shows the board preview.

## Notes

Keep account IDs and tokens out of this file: the repo is public.

- 2026-11-29: the steps are in [docs/deployment.md](../../docs/deployment.md), steps 1–5. Roughly 10 minutes: one API token, three repo settings, one workflow run.
- 2026-11-29, to watch after the first deploy: in local workerd a board image took 11–12 ms by wall clock (Node: about 7 ms warm), against the free plan's 10 ms of CPU per request. Each position is rendered once per Cloudflare location and then cached. If the Worker logs show error 1102 (exceeded CPU), the agent-side fix is a smaller image (e.g. 800 × 420) or a cheaper deflate; the other option is the paid plan, which is the owner's call.
- 2026-11-30: the owner set the API token secret and the account ID and site domain variables (checked with `gh secret list` / `gh variable list`). Merging this note to `main` runs the first deploy.
- 2026-11-30: the first deploy run's smoke test failed with curl exit 6 (hostname not resolving yet: the custom domain was created in that same run). A re-run a minute later passed. Checked by hand: `/`, `/play?g=ABoAI` and `/play.png?g=ABoAI` return 200, the OG tags are right, and the Opera Game image renders correctly.

## For the reviewer

**What:** closes the setup item; the site is live.
**Check:** `.github/workflows/deploy.yml` smoke test; a brand-new custom domain may need a re-run once.
**Tested:** deploy run 46417473061 green on re-run; owner checked a link preview on their phone.
**On merge:** deploys again (no code change).
**Left:** watch Worker logs for error 1102 (CPU) on first image renders; ADR-001 still `Proposed` for the owner to accept; `voiceover-check` (later).
Manual: none
