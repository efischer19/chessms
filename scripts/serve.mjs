// A local server for dist/ that behaves like the deployed Worker: static
// files first, then the Worker's handler (dist/worker/index.js) for /play and
// /play.png. Node standard library only.
//   npm run serve [-- --port 8000]
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, join, normalize } from "node:path";

const dist = new URL("../dist/", import.meta.url).pathname;
const portFlag = process.argv.indexOf("--port");
const port = portFlag > 0 ? Number(process.argv[portFlag + 1]) : 8000;
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".json": "application/json",
  ".map": "application/json",
};

/** A static file from dist/, as Workers Static Assets would serve it, or null. */
async function asset(pathname) {
  let file = normalize(join(dist, decodeURIComponent(pathname)));
  if (!file.startsWith(dist) || file.includes(`${dist}worker`)) return null;
  try {
    if ((await stat(file)).isDirectory()) file = join(file, "index.html");
    const body = await readFile(file);
    return new Response(body, { headers: { "content-type": types[extname(file)] ?? "application/octet-stream" } });
  } catch {
    return null;
  }
}

const env = {
  ASSETS: {
    async fetch(request) {
      return (await asset(new URL(request.url).pathname))
        ?? new Response(await readFile(join(dist, "404.html")), { status: 404, headers: { "content-type": types[".html"] } });
    },
  },
};
const worker = (await import(join(dist, "worker/index.js"))).default;

createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", `http://localhost:${port}`);
  const response = (await asset(url.pathname)) ?? (await worker.fetch(new Request(url, { method: req.method }), env, { waitUntil() {} }));
  const headers = Object.fromEntries(response.headers);
  if (headers["content-type"]?.startsWith("text/") || headers["content-type"]?.startsWith("application/json")) headers["cache-control"] = "no-store";
  res.writeHead(response.status, headers);
  res.end(Buffer.from(await response.arrayBuffer()));
}).listen(port, () => console.log(`serving dist/ at http://localhost:${port}/ (Worker routes included)`));
