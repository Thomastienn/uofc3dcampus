// Illustrative fixtures. Regenerate after floor plan edits with node bake/ceiling.ts.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import type { BuildingFile, CampusIndex, Point } from "../../schema/floorplan.ts";
import type { LayoutEntry } from "../src/campus/building.ts";
import { siteOf } from "../src/campus/sites.ts";
import { inside, toWorld } from "../src/geometry.ts";

const data = new URL("../../data/", import.meta.url);
const read = (name: string) => JSON.parse(readFileSync(new URL(name, data), "utf8"));
const campus: CampusIndex = read("campus.json");
const layout: Record<string, LayoutEntry> = read("layout.json").buildings;
const round = (n: number) => Math.round(n * 100) / 100;

/** Align luminaires with the dominant wall axis. Work in metres in the room's
 * local frame so tilted buildings get the same spacing as north-facing ones. */
function fixtures(points: Point[]) {
  let angle = 0, longest = 0;
  points.forEach(([x, z], i) => {
    const [u, v] = points[(i+1) % points.length], length = Math.hypot(u-x, v-z);
    if (length > longest) { angle = Math.atan2(v-z, u-x); longest = length; }
  });
  const c = Math.cos(angle), s = Math.sin(angle);
  const ring = points.map(([x,z]): Point => [c*x+s*z, c*z-s*x]);
  const range = (axis: number) => {
    const a = ring.map(p => p[axis]);
    const min = Math.min(...a), extent = Math.max(...a) - min;
    const count = Math.max(1, Math.round(extent / 3.6));
    return Array.from({ length: count }, (_, i) => min + extent * (i + 0.5) / count);
  };
  // Keep the entire light, including rounded positions and trim, clear of every wall.
  function clearance(x: number, z: number) {
    let d = Infinity;
    for (let i = 0; i < ring.length; i++) {
      const [a,b] = ring[i], [u,v] = ring[(i+1) % ring.length];
      const dx = u-a, dz = v-b;
      const t = Math.max(0, Math.min(1, ((x-a)*dx + (z-b)*dz) / (dx*dx + dz*dz || 1)));
      d = Math.min(d, (x-a-t*dx)**2 + (z-b-t*dz)**2);
    }
    return Math.sqrt(d);
  }
  const lights: number[][] = [];
  const zs = range(1);
  for (const x of range(0)) for (const z of zs) {
    if (!inside([x,z], ring)) continue;
    const free = clearance(x,z);
    if (free < 0.28) continue;
    const length = free > 1.05 ? 1.8 : free > 0.72 ? 1.2 : free > 0.43 ? 0.6 : 0.32;
    lights.push([round(c*x-s*z), round(c*z+s*x), length]);
  }
  return [Math.round(-angle * 1000) / 1000, ...lights];
}

let spaces = 0, count = 0;
for (const { id, file } of campus.buildings) {
  if (siteOf(id) || !layout[id]) continue;
  const building: BuildingFile = read(file);
  for (const floor of building.floors) {
    const xf = layout[id].floors[floor.id];
    if (!xf) continue;
    const rows: string[] = [];
    for (const space of floor.spaces) {
      if (space.polygon.length < 3) continue;
      const lights = fixtures(space.polygon.map(p => toWorld(xf, ...p)));
      if (lights.length < 2) continue;
      rows.push(JSON.stringify(space.id) + ": " + JSON.stringify(lights));
      spaces++;
      count += lights.length - 1;
    }
    if (rows.length) {
      const out = new URL("interiors/lighting/" + floor.id + ".json", data);
      mkdirSync(new URL(".", out), { recursive: true });
      writeFileSync(out, "{\n" + rows.join(",\n") + "\n}\n");
    }
  }
}
console.log(count, "fixtures in", spaces, "spaces");
