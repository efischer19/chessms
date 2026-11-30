import { test } from "node:test";
import assert from "node:assert/strict";
import { handle } from "../src/worker/index.js";
import type { Env } from "../src/worker/index.js";

const SHELL = `<!doctype html><html><head><title>chessms</title>
  <!--og-->
  <meta property="og:title" content="generic">
  <!--/og-->
</head><body></body></html>`;

const env: Env = {
  ASSETS: {
    fetch: async (request: Request) => new URL(request.url).pathname === "/"
      ? new Response(SHELL, { headers: { "content-type": "text/html" } })
      : new Response("not found", { status: 404 }),
  },
};

const get = (path: string): Promise<Response> => handle(new Request(`https://chess.example${path}`), env);

test("/play fills in the preview tags for the position", async () => {
  const res = await get("/play?g=ABoAJ&utm=x");
  assert.equal(res.status, 200);
  const html = await res.text();
  assert.match(html, /<title>Move 1: White played e4 · chessms<\/title>/);
  assert.match(html, /<meta property="og:title" content="Move 1: White played e4">/);
  assert.match(html, /<meta property="og:description" content="White offers a draw. Black to move.">/);
  assert.match(html, /<meta property="og:image" content="https:\/\/chess.example\/play.png\?g=ABoAJ">/);
  assert.match(html, /twitter:card" content="summary_large_image"/);
  assert.doesNotMatch(html, /generic/);
});

test("/play with a bad code still serves the page, with generic tags", async () => {
  const html = await (await get("/play?g=%3Cscript%3E")).text();
  assert.match(html, /og:title" content="Chess by link"/);
  assert.doesNotMatch(html, /<script>/);
});

test("/play.png draws the board; a bad code is a 404", async () => {
  const res = await get("/play.png?g=ABoAI");
  assert.equal(res.status, 200);
  assert.equal(res.headers.get("content-type"), "image/png");
  assert.match(res.headers.get("cache-control") ?? "", /immutable/);
  const png = new Uint8Array(await res.arrayBuffer());
  assert.deepEqual([...png.subarray(1, 4)], [80, 78, 71]);
  assert.equal((await get("/play.png?g=nope")).status, 404);
});

test("anything else goes to the static assets", async () => {
  assert.equal((await get("/elsewhere")).status, 404);
  const post = await handle(new Request("https://chess.example/play?g=A", { method: "POST" }), env);
  assert.equal(post.status, 404);
});
