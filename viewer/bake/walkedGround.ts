// The campus as Explore 3D walks it, read from disk without a browser: its walls (explore/collision.ts) and its ground (explore/footing.ts).
// Used by scripts/build_drop_spots.ts and explore/game/game.test.ts. Reading the models takes some seconds.
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { parseBin } from "../src/bin.ts";
import { latLonToWorld } from "../src/campus/model.ts";
import { collisions, onCampus } from "../src/explore/collision.ts";
import { exteriorKind } from "../src/ui/settings/models.ts";
import { glbMeshes, read, ROOT } from "./groundFit.ts";

export const walls = () => collisions((visit) => {
  for (const code of readdirSync(ROOT + "models").sort()) {
    const file = `${ROOT}models/${code}/${code}.glb`;
    if (code.startsWith("_") || exteriorKind(code) !== "buildings" || !existsSync(file)) continue;
    const [x, z] = latLonToWorld(...(read(`models/${code}/meta.json`).centroid_latlon as [number, number]));
    if (!onCampus(x, z)) continue;
    for (const { pos, tris } of glbMeshes(file)) for (let i = 0; i < tris.length; i += 3) {
      const [a, b, c] = [3 * tris[i], 3 * tris[i + 1], 3 * tris[i + 2]];
      visit(code, x + pos[a], z + pos[a + 2], x + pos[b], z + pos[b + 2], x + pos[c], z + pos[c + 2]);
    }
  }
}, Object.entries<{ center: [number, number]; size: [number, number]; status: "placed" }>(read("data/layout.json").buildings).map(([id, entry]) => ({ id, entry })));

export function soil(): Uint8Array {
  const raw = gunzipSync(readFileSync(ROOT + "data/bin/footing.bin"));
  const buf = raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength) as ArrayBuffer;
  return new Uint8Array(buf, parseBin(buf).body);
}
