import * as THREE from "three";
import type { CampusIndex } from "../../../schema/floorplan";
import { buffers, readBin, type BinFloor, type FloorParts, type Part } from "../bin";
import { addAll, mesh } from "../mesh";
import { paced, type Steps } from "../paced";
import type { Stage } from "../stage";
import { SHELL_H, type LayoutEntry } from "./building";
import { floorBatches } from "./plan/floorBatch";
import type { Plans } from "./plan/plans";
import { shade } from "./plan/shade";
import type { Built, BuiltFloor } from "./scene";
import type { Tags } from "./tags";
import { readArea } from "./selection/underTap";

/** Run async tasks, n at a time. */
export const pool = (tasks: (() => Promise<unknown>)[], n: number) =>
  Promise.all(Array.from({ length: n }, async () => {
    for (let t; (t = tasks.shift()); ) await t();
  }));

/** A floor's plan and shell walls (int16 [ax, az, bx, bz, y0, y1] per wall, bake.ts) as world [ax, az, bx, bz, ...]. */
function wallLines(buf: ArrayBuffer, body: number, parts: Part[]) {
  const out: number[] = [];
  for (const p of parts) {
    if (p.name !== "wall" && p.name !== "shell") continue;
    const { pos } = buffers(buf, body, p);
    for (let i = 0; i < pos.length; i += 6) for (let k = 0; k < 4; k++) out.push(p.o[k % 2 ? 2 : 0] + (p.s[k % 2 ? 2 : 0] * pos[i + k]) / 32767);
  }
  return Float32Array.from(out);
}

/** A building's <ID>.bin: its ground patches, and its floors without their parts. */
interface Bin { ground: Part[]; floors: BinFloor[] }
/** Each placed building's .bin, asked for by campusFiles ahead of loadBuilding. */
const ahead = new Map<string, ReturnType<typeof readBin<Bin>>>();

/** campus.json, layout.json and the buildings both have. Their .bin files are asked for here, all at once, the moment the two
 *  lists are in: they download while the terrain is built, and are in hand when loadBuildings comes to them. Asked for there,
 *  32 at a time, the second lot waited about 0.8 s on a phone behind the overlay mounting. */
export async function campusFiles() {
  const json = <T>(url: string): Promise<T> => fetch(url).then((r) => r.json());
  const [index, layout] = await Promise.all([json<CampusIndex>("/campus.json"), json<{ buildings: Record<string, LayoutEntry> }>("/layout.json")]);
  const entries = index.buildings.filter((b) => layout.buildings[b.id]);
  for (const b of entries) {
    const bin = readBin<Bin>(`/bin/${b.id}.bin`);
    bin.catch(() => {}); // loadBuilding reports it; unseen until then, a failed fetch would count as unhandled
    ahead.set(b.id, bin);
  }
  return { index, layout, entries };
}

/** A building's baked geometry (bake.ts): its ground pad goes into the stage's ground, its floors and tag into the returned group.
 *  The floors come empty: `fill()` fetches their geometry (<ID>.floors.bin) and raster plans, when the building first shows them. */
export async function loadBuilding({ ground, baseY }: Stage, plans: Plans, tags: Tags, b: CampusIndex["buildings"][number], entry: LayoutEntry): Promise<Built> {
  const y = baseY(b.id, entry.center[0], entry.center[1]);
  const pad = new THREE.Group(); // the plan's neighbour blocks at the building's ground floor
  pad.position.y = y;
  const group = new THREE.Group();
  group.position.y = y;
  // unpack in an inner block so fill()'s closure never pins the building's .bin ArrayBuffer or ground parts in memory
  let floors!: BuiltFloor[];
  let rasterMeta!: { i: number; f: Pick<BinFloor, "id" | "x" | "region"> }[];
  {
    const asked = ahead.get(b.id);
    ahead.delete(b.id); // taken once: the map must not keep the buffer either
    const { buf, head, body } = await (asked ?? readBin<Bin>(`/bin/${b.id}.bin`));
    addAll(pad, head.ground.map((p) => mesh(buf, body, p, true)));
    ground.add(pad);
    rasterMeta = [];
    floors = head.floors.map(({ raster, ...f }, i): BuiltFloor => {
      if (raster) rasterMeta.push({ i, f: { id: f.id, x: f.x, region: f.region } });
      const fg = new THREE.Group();
      fg.position.y = f.y;
      group.add(fg);
      return { ...f, raster, group: fg };
    });
  }
  /** The floors' geometry, in steps (paced.ts). They get all of it with the last one. */
  function* unpack({ buf, head, body }: Awaited<ReturnType<typeof readBin<FloorParts>>>): Steps<void> {
    const made: [Float32Array, BuiltFloor["areas"], THREE.Mesh[]][] = [];
    for (const f of head.floors) {
      const ms: THREE.Mesh[] = [];
      made.push([wallLines(buf, body, f.parts), f.areas?.map(readArea), ms]); // no areas in a bake from before them (scripts/dev-up.sh borrows the main checkout's)
      for (const p of f.parts) {
        yield;
        ms.push(mesh(buf, body, p) as THREE.Mesh);
      }
      const walls = f.parts.find((p) => p.name === "wall");
      if (!walls || floors[made.length - 1].raster) continue;
      yield;
      ms.push(shade(walls, buffers(buf, body, walls).pos));
    }
    yield;
    const batches = floorBatches(made.flatMap(([, , ms]) => ms));
    made.forEach(([walls, areas, ms], i) => {
      Object.assign(floors[i], { walls, areas });
      addAll(floors[i].group, ms);
    });
    addAll(group, batches);
  }
  let filled: Promise<void> | undefined;
  const fill = () => (filled ??= (async () => {
    // raster-only page: its walls are an image, so show a low-res lossless render instead of vectors
    const rasters = Promise.all(rasterMeta.map(({ i, f }) => plans.raster(floors[i].group, f)));
    const bin = await readBin<FloorParts>(`/bin/${b.id}.floors.bin`).finally(() => rasters);
    await paced(unpack(bin), { hurry: true }, `fill ${b.id}`);
  })().catch((e) => {
    unload(); // a dropped connection: the next call tries again, and draws the raster plans anew
    throw e;
  }));
  /** Undo fill(): free the floors' geometry, batches and raster plans (GPU and RAM); the next fill() fetches them again. */
  const unload = () => {
    filled = undefined;
    for (const o of group.children.filter((c) => c.name === "floorBatch")) (o as THREE.BatchedMesh).dispose(), o.removeFromParent();
    for (const f of floors) {
      f.walls = f.areas = undefined;
      for (const o of f.group.children.filter((c) => c !== f.tags) as THREE.Mesh[]) {
        o.removeFromParent();
        o.geometry?.dispose();
        const m = o.material as THREE.MeshBasicMaterial;
        if (m?.map) m.map.dispose(), m.dispose(); // a raster plan's own; the parts' materials are shared
      }
    }
  };
  const top = Math.max(0, ...floors.map((f) => f.group.position.y)) + SHELL_H + 4;
  tags.building(b, entry, y + top); // outside the group: the group hides behind the building's exterior model, its tag must not
  return { id: b.id, name: b.names[0] ?? b.id, entry, base: y, group, floors, fill, unload };
}

let allIn!: () => void;
/** Settles once the buildings are in (or failed): the map, the models and the scenery fetch after it, so on a slow network
 *  nothing shares the line with what search and the floors need. */
export const buildingsIn = new Promise<void>((done) => (allIn = done));

/** Every placed building, nearest the campus centre first; `each` gets a building as it comes in, `step` runs after each try
 *  (a failed one too: its ground patches may be in, and one bad file must not stop the campus from loading). */
export function loadBuildings(st: Stage, plans: Plans, tags: Tags, entries: CampusIndex["buildings"], layout: Record<string, LayoutEntry>, each: (b: Built) => void, step: () => void) {
  const dist = (id: string) => Math.hypot(...layout[id].center);
  return pool([...entries].sort((a, b) => dist(a.id) - dist(b.id)).map((b) => async () => {
    await loadBuilding(st, plans, tags, b, layout[b.id]).then(each).catch((err) => console.error(b.id, err));
    step();
  }), 32).finally(allIn); // the files are asked for already (campusFiles): this only paces building them
}
