import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import type { BuildingFile } from "../../../../schema/floorplan.ts";
import type { LayoutEntry } from "../../campus/building.ts";
import { inside, toWorld } from "../../geometry.ts";
import { fixtures } from "./lighting.ts";

test("each light stays inside its source space, including the trim on rotated fixtures", () => {
  const data = new URL("../../../../data/", import.meta.url);
  const read = (name: string) => JSON.parse(readFileSync(new URL(name, data), "utf8"));
  const layout: Record<string, LayoutEntry> = read("layout.json").buildings;
  const folder = "interiors/lighting/";
  for (const id of readdirSync(new URL(folder, data))) {
    const b: BuildingFile = read(id + ".json");
    for (const file of readdirSync(new URL(folder + id, data))) {
      const floor = id + "/" + file.replace(/\.json$/, "");
      const f = b.floors.find(f => f.id === floor)!;
      const spaces = new Map(f.spaces.map(space => [space.id, space]));
      for (const [key, profile] of Object.entries(read(folder + id + "/" + file))) {
        const polygon = spaces.get(key)!.polygon.map(p => toWorld(layout[id].floors[floor], ...p));
        const lights = fixtures({ [key]: profile as [number, ...[number, number, number][]] });
        assert.ok(lights.length > 0);
        for (const {x, z, yaw, length} of lights) {
          assert.ok(length > 0);
          const c = Math.cos(yaw), s = Math.sin(yaw);
          for (const u of [-length/2, length/2]) for (const v of [-0.11, 0.11])
            assert.ok(inside([x + c*u + s*v, z - s*u + c*v], polygon), key);
        }
      }
    }
  }
});
