# Deploying chessms

*Written 2026-11-29 for [ADR-001](../meta/adr/ADR-001-cloudflare-worker-static-assets.md). Nothing here has been run yet. Tick each step off as it's done.*

The whole site is one **Cloudflare Worker**. `npm run build` writes `dist/`. [`.github/workflows/deploy.yml`](../.github/workflows/deploy.yml) runs `wrangler deploy`, which uploads `dist/` as the Worker's static assets and `dist/worker/index.js` as its script (config in [`wrangler.jsonc`](../wrangler.jsonc)). The Worker answers at **`chess.eric-fischer.codes`** as a *custom domain*, so Cloudflare creates the DNS record and certificate itself. There's no AWS in this setup. Until the account ID in step 2 exists, the deploy job is skipped and doesn't fail.

Keep account IDs and tokens out of this public repo.

## 1. API token

- Cloudflare dashboard → My Profile → **API Tokens** → **Create Token** → template **Edit Cloudflare Workers**.
- **Account resources:** your account only. **Zone resources:** *Specific zone* → `eric-fischer.codes`.
- Name it e.g. `chessms-deploy`. Create it and copy the token (it's shown once).
- A separate token from woodwire's, so either can be revoked alone.

## 2. Repo settings

GitHub → `efischer19/chessms` → Settings → Secrets and variables → Actions:

- **Secret** `CLOUDFLARE_API_TOKEN`: the token from step 1.
- **Variable** `CLOUDFLARE_ACCOUNT_ID`: from the dashboard (Workers & Pages → the right-hand panel, or the URL).
- **Variable** `SITE_DOMAIN`: `chess.eric-fischer.codes`. This turns on the smoke test after each deploy.

## 3. Check there's no `chess` record yet

- Cloudflare → `eric-fischer.codes` → DNS → Records. A custom domain can't be attached while a `chess` record exists, so delete or rename any (none is expected).
- A proxied wildcard (`*`) record doesn't get in the way: the custom domain's own record takes precedence.

## 4. First deploy

- GitHub → Actions → **Deploy** → *Run workflow* on `main` (or merge anything to `main`).
- The first run creates the Worker `chessms`, attaches `chess.eric-fischer.codes` and issues its certificate. The certificate can take a few minutes, so the smoke test may fail on the very first run. If it does, wait five minutes and re-run the job.
- **If the deploy fails on the custom domain** with an authentication or permission error, add it by hand once: Workers & Pages → `chessms` → Settings → Domains & Routes → **Add** → Custom domain → `chess.eric-fischer.codes`. Then re-run. Later deploys only confirm that it exists.

## 5. Check it

- `https://chess.eric-fischer.codes/` shows the board. Make a move: the address becomes `/play?g=…`.
- `https://chess.eric-fischer.codes/play.png?g=ABoAI` is a picture of the board after 1. e4, from Black's side.
- Paste `https://chess.eric-fischer.codes/play?g=ABoAI` into a chat with yourself (iMessage, WhatsApp, Slack). The preview should say *"Move 1: White played e4"* with the board picture. Some apps cache previews per URL, so test with a new link each time.
- Workers & Pages → `chessms` → **Logs** shows one JSON line per render, with how long it took. The free plan allows about 10 ms of CPU per request; image renders measured about 7 ms warm in Node. If many requests fail with error 1102 (CPU limit), the options are a smaller image or the paid plan (ADR-001).

## Afterwards

- Every merge to `main` deploys. The edge cache for `/play` and `/play.png` is keyed by build, so a deploy starts it fresh.
- To take the site down: Workers & Pages → `chessms` → Settings → **Delete**. That removes the custom domain too.
