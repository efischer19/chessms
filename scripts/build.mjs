// Copies public/ into dist/ after tsc has compiled src/ there, and stamps
// __BUILD_ID__ into the files that contain it. Node standard library only.
import { cp, readdir, readFile, writeFile } from "node:fs/promises";
import { join, relative } from "node:path";
import { execFileSync } from "node:child_process";

const root = new URL("..", import.meta.url).pathname;
const dist = join(root, "dist");

function buildId() {
  const time = Date.now().toString(36);
  try {
    return `${execFileSync("git", ["rev-parse", "--short", "HEAD"], { cwd: root }).toString().trim()}-${time}`;
  } catch {
    return time;
  }
}

await cp(join(root, "public"), dist, { recursive: true });

const id = buildId();
const files = (await readdir(dist, { recursive: true, withFileTypes: true }))
  .filter((e) => e.isFile())
  .map((e) => relative(dist, join(e.parentPath, e.name)).split("\\").join("/"));
for (const f of files.filter((f) => /\.(html|js)$/.test(f))) {
  const file = join(dist, f);
  const text = await readFile(file, "utf8");
  if (!text.includes("__BUILD_ID__")) continue;
  await writeFile(file, text.replaceAll("__BUILD_ID__", id));
}
console.log(`built dist/ (${id})`);
