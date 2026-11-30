# Cloudflare setup for chess.eric-fischer.codes

Opened 2026-11-29. Needs: you
Priority: now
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
