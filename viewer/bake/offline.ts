// After vite build: hash dist into dist/offline.json (src/offline/files.ts Manifest) and build the service worker to
// dist/sw.js with that build's version in it, so a deploy that changes any file is a new worker the browsers pick up.

import { createHash } from "node:crypto";
import { readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { build } from "vite";
import { kept, MANIFEST, type Manifest } from "../src/offline/files.ts";

const VIEWER = new URL("..", import.meta.url).pathname;
const DIST = VIEWER + "dist";
// the host compresses text on the wire (Cloudflare: gzip or brotli); pictures, models and our .bin are compressed already
const TEXT = /\.(json|js|css|html|svg|txt)$/;
const hash = (b: Buffer | string) => createHash("sha256").update(b).digest("hex").slice(0, 16);

// shortcut: the map before it was split (bake/ground.ts), left in data/bin for older worktrees that link to it; drop this line when none does
rmSync(DIST + "/bin/osm.bin", { force: true });

const files: Manifest["files"] = {};
for (const rel of readdirSync(DIST, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => `${e.parentPath}/${e.name}`.slice(DIST.length))) {
  if (!kept(rel)) continue;
  const b = readFileSync(DIST + rel);
  files[rel] = [hash(b), b.length, TEXT.test(rel) ? gzipSync(b).length : b.length];
}
// every first visit waits for this one before its map shows
const start = files[/<script type="module"[^>]* src="([^"]+)"/.exec(readFileSync(DIST + "/index.html", "utf8"))![1]][2] / 1024;
if (start > 400) throw new Error(`the start script is ${start.toFixed(0)} KB gzipped, over 400 (359 in Dec 2026): what first shows later goes in a chunk of its own, by import()`);
const version = hash(JSON.stringify(files)).slice(0, 12);
writeFileSync(DIST + MANIFEST, JSON.stringify({ version, files } satisfies Manifest));

await build({
  configFile: false, publicDir: false, logLevel: "warn", root: VIEWER,
  define: { __VERSION__: JSON.stringify(version) },
  build: { outDir: DIST, emptyOutDir: false, copyPublicDir: false, lib: { entry: VIEWER + "src/offline/sw.ts", formats: ["iife"], name: "sw", fileName: () => "sw.js" } },
});
// an open page reads there which build is out (src/offline/offline.ts): without it, each return to the app would reload it
if (!readFileSync(DIST + "/sw.js", "utf8").includes(version)) throw new Error("dist/sw.js does not hold its version");
const mb = (n: number) => `${(n / 1e6).toFixed(0)} MB`;
const all = Object.values(files);
console.log(`offline: ${version}, ${all.length} files, ${mb(all.reduce((s, f) => s + f[1], 0))} on disk, ${mb(all.reduce((s, f) => s + f[2], 0))} to download; start script ${start.toFixed(0)} KB`);
