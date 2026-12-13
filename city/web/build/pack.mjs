// node build/pack.mjs: the files Ultra needs, from web/data into data/ultra, which is in git and goes out with the app.
// Each is cut into parts a host takes (Cloudflare: 25 MiB, GitHub: 100 MB), zipped where that helps. The photos leave out their
// sharpest level, as `lite` does. parts.json: { bytes: of all files unpacked, files: { name: [parts, zipped] } }.
import { lstatSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from "node:fs";
import { gzipSync } from "node:zlib";

const FROM = new URL("../data/", import.meta.url), TO = new URL("../../../data/ultra/", import.meta.url);
const PART = 24 << 20, LITE = ["core", "sharp", "mid", "far"], MATS = ["concrete", "brick", "gravel", "stucco"];
const FILES = [
  ...[...LITE, ...MATS.flatMap((m) => [`${m}_diff`, `${m}_nor`])].map((n) => `${n}.bc7`),
  ...["sky_inner", "gi_inner", "sky_outer", "gi_outer", "wall_inner", "wall_outer", "flat_sharp", "flat_mid"].map((n) => `${n}.rgba`),
  "height_inner.rg16f", "height_outer.rg16f", "terr_inner.rg16f", "sky.r11", "lut.rgba16f", "mesh.bin", "trees.bin", "cars.bin",
];

const photo = JSON.parse(readFileSync(new URL("photo.json", FROM))), from = {};
for (const n of LITE) {
  const at = (from[`${n}.bc7`] = photo[n].levels[1][2]);
  photo[n].levels = photo[n].levels.slice(1).map(([w, h, o, s]) => [w, h, o - at, s]);
}

// data/ultra was once a link to web/data, the only copy of it
if (lstatSync(TO.pathname.slice(0, -1), { throwIfNoEntry: false })?.isSymbolicLink()) throw new Error("data/ultra is a link: remove the link first");
mkdirSync(TO, { recursive: true });
for (const f of readdirSync(TO)) if (/\.\d+\.bin$/.test(f)) unlinkSync(new URL(f, TO));
const parts = { bytes: 0, files: {} };
let sent = 0;
for (const name of FILES) {
  const all = readFileSync(new URL(name, FROM)).subarray(from[name] ?? 0);
  const raw = Array.from({ length: Math.ceil(all.length / PART) }, (_, i) => all.subarray(i * PART, (i + 1) * PART));
  const small = raw.map((b) => gzipSync(b, { level: 9 })), size = (l) => l.reduce((s, b) => s + b.length, 0);
  const zip = size(small) < all.length * 0.9; // less is not worth the time to unpack
  (zip ? small : raw).forEach((b, i) => writeFileSync(new URL(`${name}.${i}.bin`, TO), b));
  parts.files[name] = [raw.length, zip];
  parts.bytes += all.length;
  sent += size(zip ? small : raw);
}
for (const n of ["light.json", "mesh.json", "z0.json"]) writeFileSync(new URL(n, TO), readFileSync(new URL(n, FROM)));
writeFileSync(new URL("photo.json", TO), JSON.stringify(photo));
writeFileSync(new URL("parts.json", TO), JSON.stringify(parts));
console.log(`data/ultra: ${readdirSync(TO).length} files, ${(sent / 1e6).toFixed(0)} MB for ${(parts.bytes / 1e6).toFixed(0)} MB`);
