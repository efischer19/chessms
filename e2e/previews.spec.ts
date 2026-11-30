import { expect, test } from "@playwright/test";

test("/play carries preview tags for the position", async ({ request }) => {
  const html = await (await request.get("/play?g=ABoAI")).text();
  expect(html).toContain('<meta property="og:title" content="Move 1: White played e4">');
  expect(html).toContain('<meta property="og:description" content="Black to move. Tap to play your move.">');
  expect(html).toMatch(/<meta property="og:image" content="http:\/\/localhost:\d+\/play\.png\?g=ABoAI">/);
});

test("/play.png is a PNG; a bad code is a 404", async ({ request }) => {
  const res = await request.get("/play.png?g=ABoAI");
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toBe("image/png");
  expect((await res.body()).subarray(1, 4).toString()).toBe("PNG");
  expect((await request.get("/play.png?g=zzz")).status()).toBe(404);
});
