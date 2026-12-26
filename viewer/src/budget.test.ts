// Phone budget: what the whole campus costs once loaded, estimated from the baked files, so a data
// or viewer change that blows up memory fails here instead of on someone's phone.
// Run `npm run bake` first. Real-browser numbers (load time, RAM, frame time): `npm run bench`.
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { test } from "node:test";
import { gunzipSync, gzipSync } from "node:zlib";
import type { Prop } from "../../schema/floorplan";
import { CELL } from "./geometry.ts";
import { ATLAS_W, packSigns } from "./interior/placeSigns.ts";
import { ROOM_MODELS } from "./interior/roomProps.ts";
import { stairPieces } from "./interior/stair.ts";
import { bankMesh, type Banks } from "./map/ground/snowbanks.ts";

// draw calls are the main CPU cost per frame: mid-range phones stay smooth up to ~1000-2000
// download 15 -> 16 MB: the map's tree, car and train kinds (hi tiers) add ~0.7 MB
// download 16 -> 18 MB: campus grew to 125 models (~17.3 MB); 18 leaves room for the life/ movers
// download 18 -> 50 MB: allowed for phones; the adaptive ground (bin/terrain.bin ~0.1 MB, its drape in osm.bin +0.7 MB)
// GPU 250 -> 350 MB: room for the remodelled buildings, whose full models are counted here though phones start on the _lo ones;
// provisional, not measured on a phone: lower it again if High proves too heavy
const BUDGET = { gpuMB: 350, downloadMB: 50, drawCalls: 2000 };
// shortcut: copies of campus/plan/plans.ts constants (importing it pulls in three.js and the DOM), update both together
const RASTER_PX = 512; // phone raster-only floor texture, longest side
const OVERLAY_MB = 16; // phone selected-floor overlay, 2048 px
const SCREEN_MB = 30; // ~1080x2400 at dpr 2: colour + depth + label layer
// shortcut: size of the shared trim sheets (models/_shared, meta.json texture_px), update together
const TRIM_PX = 1024 * 2048 + 256 * 512;
const CLOUDS_PX = 2048 * 512; // data/clouds/medium.webp, the sky below high (lighting/clouds.ts), two bytes a pixel
// shortcut: copies of interior/propMeshes.ts constants, update both together
const STOREY = 4, SEAT = 0.54; // m, stair rise, seat spacing

const DATA = new URL("../../data/", import.meta.url).pathname;
const MB = 2 ** 20;

interface Part { mat: string; len: number; col?: number; n?: number }

/** GPU bytes of an index of n over v vertices. */
const indexBytes = (n: number, v: number) => n * (v > 65535 ? 4 : 2);

function campus() {
  let download = 0, geometry = 0, drawCalls = 0;
  let unbatched = 0; // extra draws on a browser without WEBGL_multi_draw
  for (const f of readdirSync(DATA + "bin")) {
    const gz = readFileSync(`${DATA}bin/${f}`);
    download += gz.length;
    const buf = gunzipSync(gz);
    // the map (map/ground/fills/code.ts) has no floors; on it, shelters, their benches, stop signs, sign faces, each train and prop kind are one mesh each
    // a building is two files: <ID>.bin (ground, no parts on its floors) and <ID>.floors.bin (the floors' parts, fetched when it
    // opens). Both count: this is the worst case, every building opened in one visit
    const head: { ground?: Part[]; squares?: (number[] | { parts: Part[] })[]; corners?: Part[]; floors?: { parts?: Part[] }[]; trees?: number[]; treeKinds?: string[]; cars?: number[]; marks?: object; props?: object; banks?: Banks } = JSON.parse(buf.subarray(4, 4 + buf.readUInt32LE(0)).toString());
    // a mesh per map square: int16 xyz and rgb a corner, uint16 triangles (a piece of n corners is n - 2)
    for (const s of head.squares ?? []) if (Array.isArray(s)) drawCalls++, (geometry += s[2] * 9 + (s[4] - 2 * s[3]) * 6);
    if (head.trees) drawCalls++; // map/ground/instancing/tierBatch.ts: every tree in one BatchedMesh
    if (head.cars) drawCalls++; // and every parked car in another
    if (head.marks) drawCalls += 6; // shelters, shelter benches, stop signs, sign faces, two train kinds
    if (head.props) drawCalls += Object.keys(head.props).length; // street furniture: one instanced mesh per kind
    if (head.banks) {
      // life/winter/banks.ts: the snowbanks in one mesh (built only once snow lies), float pos + normal
      const { lift, index } = bankMesh(head.banks, () => 0);
      drawCalls++;
      geometry += lift.length * 24 + indexBytes(index.length, lift.length);
    }
    const floorParts = (head.floors ?? []).flatMap((fl) => fl.parts ?? []);
    const ground = [...(head.ground ?? []), ...(head.squares ?? []).flatMap((s) => ("parts" in s ? s.parts : [])), ...(head.corners ?? [])]; // the kerbs' squares and corners too (map/ground/kerb/draw.ts)
    for (const p of [...ground, ...floorParts]) {
      const wall = p.mat === "wall" || p.mat === "shell" || p.mat === "block";
      // mesh.ts mesh(): walls expand 6 int16 per segment to 18 (two triangles) and get a 4-byte normal at each of the 6 corners
      geometry += wall ? p.len * 3 * 2 + p.len * 4 : p.len * 2;
      if (p.col !== undefined) geometry += p.len;
    }
    for (const p of ground) {
      drawCalls++;
      if (p.n) geometry += indexBytes(p.n, p.len / 3);
    }
    // campus/plan/floorBatch.ts: one BatchedMesh per building and material, one multi-draw call with WEBGL_multi_draw (Chrome,
    // Safari and Android have it); its index is sized by the whole batch, plus its matrix and indirection textures
    for (const mat of new Set(floorParts.map((p) => p.mat))) {
      const parts = floorParts.filter((p) => p.mat === mat);
      drawCalls++;
      unbatched += parts.length - 1;
      geometry += indexBytes(parts.reduce((s, p) => s + (p.n ?? 0), 0), parts.reduce((s, p) => s + p.len / 3, 0));
      const side = Math.max(4, Math.ceil(Math.sqrt(parts.length * 4) / 4) * 4);
      geometry += side * side * 16 + Math.ceil(Math.sqrt(parts.length)) ** 2 * 4;
    }
  }
  const floors: Record<string, { region: number[] }> = JSON.parse(readFileSync(DATA + "raster_fit.json", "utf8")).floors;
  let raster = 0;
  for (const { region: [x0, y0, x1, y1] } of Object.values(floors)) {
    const k = RASTER_PX / Math.max(x1 - x0, y1 - y0);
    raster += Math.round((x1 - x0) * k) * Math.round((y1 - y0) * k) * 4 * (4 / 3); // RGBA + mipmaps
    drawCalls++;
  }
  // exterior models (run `npm run models`): one draw call each, worst case unindexed float pos + normal + uv
  const { models, tiers }: { models: { triangles: number }[]; tiers: string[] } = JSON.parse(readFileSync(DATA + "models.json", "utf8"));
  for (const m of models) (geometry += m.triangles * 3 * 32), drawCalls++;
  const lighter = new Set(tiers); // a _md/_lo tier is fetched instead of its high model, never with it
  for (const f of readdirSync(DATA + "models", { recursive: true, encoding: "utf8" })) {
    const st = statSync(DATA + "models/" + f);
    // trees and cars fetch every tier at or under the level's (map/ground/instancing/tierBatch.ts picks one per copy by distance);
    // _surroundings/ is high-only (phones default to medium, never downloaded on phones)
    if (st.isFile() && !/^_surroundings\//.test(f) && (!lighter.has("/models/" + f) || /^_(trees|vehicles)/.test(f))) download += st.size;
  }
  // interior props (interior/propMeshes.ts loadProps): one instanced mesh per kind, material and CELL square; a 64-byte matrix per instance
  const json = readFileSync(DATA + "props.json");
  download += gzipSync(json).length; // hosts gzip JSON
  download += statSync(DATA + "clouds/medium.webp").size;
  const glbMats = (n: string) => {
    const glb = readFileSync(`${DATA}models/_interior/${n}.glb`);
    return JSON.parse(glb.subarray(20, 20 + glb.readUInt32LE(12)).toString()).materials.length;
  };
  const mats: Record<string, number> = Object.fromEntries(["door", "entrance", "elevator", "pillar_square", "pillar_round", "washroom_sign"].map((n) => [n, glbMats(n)]));
  mats.door++; // farDoor
  const sets = new Set<string>();
  const signs: number[] = []; // widths of the place name boards
  let instances = 0, tinted = 0;
  for (const p of Object.values(JSON.parse(json.toString()) as Record<string, Prop[]>).flat()) {
    const [x, z] = "ring" in p ? p.ring[0] : [p.x, p.z];
    const c = `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
    const add = (k: string, n: number, m = 1) => {
      const set = ROOM_MODELS.has(k) ? k : k + c;
      if (!sets.has(set)) sets.add(set), (drawCalls += m);
      instances += n;
    };
    if (p.kind === "item") add(p.model, p.n ?? 1, p.model === "paint" ? 1 : existsSync(`${DATA}models/_interior/${p.model}.glb`) ? glbMats(p.model) : NaN), p.c && (tinted += p.n ?? 1);
    else if (p.kind === "sign") signs.push(p.w);
    else if (p.kind === "line") add("line", 1);
    else if ("ring" in p) p.kind === "shaft" ? add("shaft", p.ring.length) : (add("guard", p.ring.length), add("cap", p.ring.length));
    else if (p.kind === "stair") for (const s of stairPieces(p, STOREY)) add(s.part, 1);
    else if (p.kind === "seating") add("seat", Math.max(1, Math.round((p.w ?? 1) / SEAT))), (p.y ?? 0) > 0 && add("tier", 1);
    else {
      const k = p.kind === "pillar" ? (p.round ? "pillar_round" : "pillar_square") : p.kind === "washroom" ? "washroom_sign" : p.kind;
      add(k, 1, mats[k]);
    }
  }
  geometry += instances * 64 + tinted * 12; // instance colours
  // interior/placeSigns.ts: all boards one mesh (4 float pos + uv + colour vertices and 6 indices each) and a one-byte atlas
  if (signs.length) drawCalls++;
  geometry += signs.length * (4 * 32 + 12);
  const textures = TRIM_PX * 4 * (4 / 3) + CLOUDS_PX * 2 * (4 / 3) + (signs.length ? ATLAS_W * packSigns(signs).height * (4 / 3) : 0);
  return { download: download / MB, geometry: geometry / MB, raster: raster / MB, textures: textures / MB, models: models.length, props: instances, drawCalls, noMultiDraw: drawCalls + unbatched };
}

// what the first view waits for (first/unpack.ts, started by index.html); 850 KB is 0.75 s of 4G, 740 used (Dec 2026)
test("the first view's files fit their budget", () => {
  const kb = ["terrain", "ground", "plain"].reduce((s, f) => s + statSync(`${DATA}bin/${f}.bin`).size, 0) / 1024;
  assert.ok(kb <= 850, `terrain, ground and plain.bin are ${kb.toFixed(0)} KB: over 850, every visit starts later`);
});

test("whole campus fits the phone budget", () => {
  const c = campus();
  const gpu = c.geometry + c.raster + c.textures + OVERLAY_MB + SCREEN_MB;
  const r = (n: number) => +n.toFixed(1);
  console.log("phone budget:", { gpuMB: r(gpu), geometryMB: r(c.geometry), rasterMB: r(c.raster), modelTexturesMB: r(c.textures), models: c.models, overlayMB: OVERLAY_MB,
    screenMB: SCREEN_MB, downloadMB: r(c.download), propInstances: c.props, drawCalls: c.drawCalls, drawCallsWithoutMultiDraw: c.noMultiDraw }, "budget:", BUDGET);
  assert.ok(gpu <= BUDGET.gpuMB, `GPU ${r(gpu)} MB > ${BUDGET.gpuMB} MB`);
  assert.ok(c.download <= BUDGET.downloadMB, `download ${r(c.download)} MB > ${BUDGET.downloadMB} MB`);
  assert.ok(c.drawCalls <= BUDGET.drawCalls, `${c.drawCalls} draw calls > ${BUDGET.drawCalls}`);
});
