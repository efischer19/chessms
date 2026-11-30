/**
 * The Cloudflare Worker (ADR-001). Static files are served from the Worker's
 * assets; wrangler.jsonc's `run_worker_first` sends these two paths here first:
 *   /play?g=…      the app page, with Open Graph tags for that position
 *   /play.png?g=…  a picture of the board, for chat previews
 * Both are pure functions of the code, so they're cached at the edge.
 */
import { previewDescription, previewTitle } from "../core/describe.js";
import { finalPosition } from "../core/game.js";
import { IMAGE_HEIGHT, IMAGE_WIDTH, renderBoardPng } from "../core/image.js";
import { decodeGame, encodeGame } from "../core/link.js";
import { inCheck, kingSquare } from "../core/movegen.js";

export interface Env {
  readonly ASSETS: { fetch(request: Request): Promise<Response> };
}

interface Context {
  waitUntil(promise: Promise<unknown>): void;
}

/** The edge cache (Cloudflare's `caches.default`), when there is one. */
interface EdgeCache {
  match(request: Request): Promise<Response | undefined>;
  put(request: Request, response: Response): Promise<void>;
}

const BUILD = "__BUILD_ID__";
const SITE = "chessms";

function edgeCache(): EdgeCache | null {
  const caches = (globalThis as { caches?: { default?: EdgeCache } }).caches;
  return caches?.default ?? null;
}

const escapeHtml = (s: string): string =>
  s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] ?? c);

function log(event: string, fields: Record<string, unknown>): void {
  console.log(JSON.stringify({ event, ...fields }));
}

/** The meta tags for a code, or the generic ones if it isn't a game. */
export function previewTags(origin: string, code: string | null): { title: string; tags: string } {
  const decoded = code === null ? null : decodeGame(code);
  const game = decoded && !("error" in decoded) ? decoded : null;
  const canonical = game ? encodeGame(game.game) : "A";
  const title = game ? previewTitle(game.replay, game.game.status) : "Chess by link";
  const description = game ? previewDescription(game.replay, game.game.status)
    : "Play chess with a friend in any chat: every move is a link.";
  const page = `${origin}/play?g=${canonical}`;
  const image = `${origin}/play.png?g=${canonical}`;
  const tags = [
    ["og:type", "website"], ["og:site_name", SITE], ["og:title", title], ["og:description", description],
    ["og:url", page], ["og:image", image], ["og:image:type", "image/png"],
    ["og:image:width", String(IMAGE_WIDTH)], ["og:image:height", String(IMAGE_HEIGHT)],
    ["og:image:alt", `Chessboard. ${title}`],
  ].map(([k, v]) => `<meta property="${k}" content="${escapeHtml(v ?? "")}">`);
  tags.push(
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${escapeHtml(title)}">`,
    `<meta name="twitter:description" content="${escapeHtml(description)}">`,
    `<meta name="twitter:image" content="${escapeHtml(image)}">`,
    `<link rel="canonical" href="${escapeHtml(page)}">`,
  );
  return { title, tags: tags.join("\n  ") };
}

async function playPage(url: URL, env: Env): Promise<Response> {
  const shell = await env.ASSETS.fetch(new Request(new URL("/", url)));
  if (!shell.ok) return shell;
  const html = await shell.text();
  const { title, tags } = previewTags(url.origin, url.searchParams.get("g"));
  const page = html
    .replace(/<!--og-->[\s\S]*<!--\/og-->/, tags)
    .replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(title)} · ${SITE}</title>`);
  return new Response(page, {
    headers: {
      "content-type": "text/html; charset=utf-8",
      // Short in browsers so a deploy shows up; the edge copy is keyed by build.
      "cache-control": "public, max-age=300",
    },
  });
}

async function playImage(url: URL): Promise<Response> {
  const decoded = decodeGame(url.searchParams.get("g") ?? "");
  if ("error" in decoded) return new Response("not a game", { status: 404, headers: { "content-type": "text/plain" } });
  const pos = finalPosition(decoded.replay);
  const last = decoded.replay.moves[decoded.replay.moves.length - 1] ?? null;
  const png = await renderBoardPng(pos, last, pos.turn, inCheck(pos) ? kingSquare(pos.board, pos.turn) : -1);
  return new Response(png as Uint8Array<ArrayBuffer>, {
    headers: { "content-type": "image/png", "cache-control": "public, max-age=31536000, immutable" },
  });
}

export async function handle(request: Request, env: Env, ctx?: Context): Promise<Response> {
  const url = new URL(request.url);
  const route = url.pathname === "/play" ? playPage : url.pathname === "/play.png" ? playImage : null;
  if (!route || (request.method !== "GET" && request.method !== "HEAD")) return env.ASSETS.fetch(request);
  // One cache entry per code and build; other query parameters are ignored.
  const key = new URL(url.pathname, url);
  key.searchParams.set("g", url.searchParams.get("g") ?? "");
  key.searchParams.set("b", BUILD);
  const cacheKey = new Request(key.href);
  const cache = edgeCache();
  const hit = await cache?.match(cacheKey);
  if (hit) return hit;
  const started = Date.now();
  let response: Response;
  try {
    response = await route(url, env);
  } catch (e) {
    log("error", { path: url.pathname, g: url.searchParams.get("g"), message: e instanceof Error ? e.message : String(e) });
    return new Response("something went wrong", { status: 500, headers: { "content-type": "text/plain" } });
  }
  log("render", { path: url.pathname, status: response.status, ms: Date.now() - started });
  if (cache && response.ok && ctx) ctx.waitUntil(cache.put(cacheKey, response.clone()));
  return response;
}

export default {
  fetch(request: Request, env: Env, ctx: Context): Promise<Response> {
    return handle(request, env, ctx);
  },
};
