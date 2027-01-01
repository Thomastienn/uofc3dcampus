// Offline: models/<CODE>/meta.json -> data/models.json (ModelManifest), and copy what the viewer
// fetches (the .glb files, their _md/_lo tiers and the textures they reference) into data/models/, so vite
// serves and builds them from its public dir. Run: node bake/models.ts
// Directories starting with "_" and model variants without <CODE>/<CODE>.glb are skipped.
import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, relative, resolve } from "node:path";
import { gzipSync } from "node:zlib";
import type { BuildingModel, ModelManifest } from "../../schema/model";
import { parseMeta } from "../src/campus/model.ts";
import { binWriter } from "../src/bin.ts";
import { DETAILS } from "../src/map/ground/details/kinds.ts";
import { kindsAt, packUrl, stepsOf, type Pack } from "../src/map/ground/details/shown.ts";
import { ladder } from "../src/map/ground/instancing/tierBatch.ts";
import { interiorGlbs } from "./interiorModels.ts";

const MODELS = new URL("../../models/", import.meta.url).pathname;
const DATA = new URL("../../data/", import.meta.url).pathname;

/** Relative URIs a .glb references (textures, external buffers). */
function externalUris(glb: Buffer, file: string): string[] {
  if (glb.toString("latin1", 0, 4) !== "glTF") throw new Error(`${file}: not a binary glTF`);
  const json = JSON.parse(glb.toString("utf8", 20, 20 + glb.readUInt32LE(12)));
  return [...(json.images ?? []), ...(json.buffers ?? [])].map((x: { uri?: string }) => x.uri).filter((u): u is string => !!u && !u.startsWith("data:"));
}

rmSync(DATA + "models", { recursive: true, force: true }); // generated: drop models that were removed
const models: BuildingModel[] = [];
const tiers: string[] = [];
const copy = new Set<string>();
/** A .glb and the files it references, which must exist inside models/. */
function copyGlb(glb: string) {
  copy.add(glb);
  for (const uri of externalUris(readFileSync(glb), relative(MODELS, glb))) {
    const f = resolve(dirname(glb), decodeURIComponent(uri));
    if (relative(MODELS, f).startsWith("..")) throw new Error(`${relative(MODELS, glb)}: ${uri} is outside models/`);
    if (!existsSync(f)) throw new Error(`${relative(MODELS, glb)}: ${uri} not found`);
    copy.add(f);
  }
}
for (const dir of readdirSync(MODELS).sort()) {
  if (dir.startsWith("_") || !existsSync(`${MODELS}${dir}/${dir}.glb`)) {
    if (!dir.startsWith("_")) console.warn(`skip models/${dir}: no ${dir}.glb`);
    continue;
  }
  const meta = `${MODELS}${dir}/meta.json`;
  if (!existsSync(meta)) throw new Error(`models/${dir}/meta.json missing`);
  models.push(parseMeta(dir, JSON.parse(readFileSync(meta, "utf8"))));
  copyGlb(`${MODELS}${dir}/${dir}.glb`);
  for (const t of ["_md", "_lo", "_site", "_site_md", "_site_lo"]) { // _site: as a building site (campus/exterior.ts)
    if (!existsSync(`${MODELS}${dir}/${dir}${t}.glb`)) continue;
    copyGlb(`${MODELS}${dir}/${dir}${t}.glb`);
    tiers.push(`/models/${dir}/${dir}${t}.glb`);
  }
}
// interior props interior/propMeshes.ts instances per floor (models/_interior/build_interior.py, <area>/build.py), no
// textures: copied flat by name from wherever under models/_interior they live (interiorModels.ts)
for (const [name, f] of interiorGlbs()) {
  if (externalUris(readFileSync(f), relative(MODELS, f)).length) throw new Error(`${relative(MODELS, f)}: interior glbs must be self-contained`);
  mkdirSync(DATA + "models/_interior", { recursive: true });
  cpSync(f, `${DATA}models/_interior/${name}.glb`);
}
// families map/ground/dressing.ts instances on the map (models/_tools/PROPS.md): each kind in variants.json at three tiers, and variants.json
for (const fam of ["_props", "_vehicles", "_trees", "_transit"]) {
  const list = `${MODELS}${fam}/variants.json`;
  if (!existsSync(list)) continue;
  copy.add(list);
  for (const { kind } of JSON.parse(readFileSync(list, "utf8")) as { kind: string }[]) {
    copyGlb(`${MODELS}${fam}/${kind}.glb`);
    for (const t of ["_md", "_lo"]) copyGlb(`${MODELS}${fam}/${kind}${t}.glb`), tiers.push(`/models/${fam}/${kind}${t}.glb`);
  }
}
// the buses life/movers/buses.ts drives (models/_vehicles/build_bus.py): the kinds and sign panels of buses.json at three tiers,
// kept out of variants.json so parked cars skip them
const buses = `${MODELS}_vehicles/buses.json`;
copy.add(buses);
for (const kind of Object.keys((JSON.parse(readFileSync(buses, "utf8")) as { kinds: object }).kinds)) {
  copyGlb(`${MODELS}_vehicles/${kind}.glb`);
  for (const t of ["_md", "_lo"]) copyGlb(`${MODELS}_vehicles/${kind}${t}.glb`), tiers.push(`/models/_vehicles/${kind}${t}.glb`);
}
// the lawn animals life/animals.ts walks (models/_animals/build_animals.py): full tier only
for (const k of ["gopher", "magpie", "hare", "goose", "snow_duck"]) copyGlb(`${MODELS}_animals/${k}.glb`);
// the winter sidewalk plow life/winter/plow.ts drives (models/_vehicles/build_plow.py): full tier only, two of them at most
copyGlb(`${MODELS}_vehicles/sidewalk_plow.glb`);
// high-only surrounding procedural buildings (models/_surroundings/build.py)
if (existsSync(`${MODELS}_surroundings/surroundings.glb`)) copyGlb(`${MODELS}_surroundings/surroundings.glb`);
for (const f of copy) {
  const to = DATA + "models/" + relative(MODELS, f);
  mkdirSync(dirname(to), { recursive: true });
  cpSync(f, to);
}
// the small details of the map (models/_details/), a pack per first level and tier (map/ground/details/shown.ts Pack)
mkdirSync(DATA + "models/_details", { recursive: true });
for (const from of ["low", "medium", "high"] as const) for (const tier of ["high", "medium", "low"] as const) {
  const at: Pack["at"] = {}, glbs: Buffer[] = [];
  for (const kind of kindsAt(from)) {
    if (DETAILS[kind].from !== from || !(["high", "medium", "low"] as const).some((l) => kindsAt(l).includes(kind) && stepsOf(kind, ladder(l)).includes(tier))) continue;
    const glb = readFileSync(`${MODELS}_details/${kind}${{ high: "", medium: "_md", low: "_lo" }[tier]}.glb`);
    at[kind] = [glbs.reduce((n, b) => n + b.length, 0), glb.length];
    glbs.push(glb);
  }
  writeFileSync(DATA + packUrl(from, tier).slice(1), gzipSync(Buffer.concat([binWriter().pack({ at }), ...glbs]), { level: 9 }));
}
const manifest: ModelManifest = { formatVersion: 1, models, tiers };
writeFileSync(DATA + "models.json", JSON.stringify(manifest));
const sum = (k: "triangles" | "bytes") => models.reduce((s, m) => s + m[k], 0);
console.log(models.length, "models,", sum("triangles"), "triangles,", (sum("bytes") / 2 ** 20).toFixed(2), "MB glb,", copy.size - models.length - tiers.length, "other files (textures, map kinds),", tiers.length, "md/lo tiers");
