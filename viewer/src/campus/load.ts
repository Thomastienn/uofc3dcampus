import * as THREE from "three";
import type { CampusIndex } from "../../../schema/floorplan";
import { readBin, type BinFloor, type Part } from "../bin";
import { addAll, mesh } from "../mesh";
import type { Stage } from "../stage";
import { SHELL_H, type LayoutEntry } from "./building";
import { floorBatches } from "./floorBatch";
import type { Plans } from "./plans";
import type { Built, BuiltFloor } from "./scene";
import type { Tags } from "./tags";

/** Run async tasks, n at a time. */
export const pool = (tasks: (() => Promise<unknown>)[], n: number) =>
  Promise.all(Array.from({ length: n }, async () => {
    for (let t; (t = tasks.shift()); ) await t();
  }));

/** A building's baked geometry (bake.ts): its ground pad goes into the stage's ground, its floors and tag into the returned group. */
export async function loadBuilding({ ground, baseY }: Stage, plans: Plans, tags: Tags, b: CampusIndex["buildings"][number], entry: LayoutEntry): Promise<Built> {
  const { buf, head, body } = await readBin<{ ground: Part[]; floors: BinFloor[] }>(`/bin/${b.id}.bin`);
  const y = baseY(b.id, entry.center[0], entry.center[1]);
  const pad = new THREE.Group(); // the plan's ground (roads, neighbours) at the building's ground floor
  pad.position.y = y;
  addAll(pad, head.ground.map((p) => mesh(buf, body, p, true)));
  ground.add(pad);
  const group = new THREE.Group();
  group.position.y = y;
  const floors = head.floors.map(({ parts, raster, ...f }): BuiltFloor => {
    const fg = new THREE.Group();
    fg.position.y = f.y;
    group.add(fg);
    addAll(fg, parts.map((p) => mesh(buf, body, p)));
    // raster-only page: its walls are an image, so show a low-res lossless render instead of vectors
    if (raster) plans.raster(fg, f);
    return { ...f, group: fg };
  });
  addAll(group, floorBatches(floors.map((f) => f.group))); // plans.raster only queues, so the groups hold bin parts alone
  const top = Math.max(0, ...floors.map((f) => f.group.position.y)) + SHELL_H + 4;
  tags.building(b, entry, y + top); // outside the group: the group hides behind the building's exterior model, its tag must not
  return { id: b.id, name: b.names[0] ?? b.id, entry, base: y, group, floors };
}
