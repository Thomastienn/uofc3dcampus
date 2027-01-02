import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { bakeOsmGround, MAP_KINDS, type OsmGround } from "../osmGround.ts";
import { worldToLatLon } from "../../../campus/model.ts";
import { UNPAINTED } from "../paint/strokes.ts";
import { patched } from "./patch.ts";

const osm: OsmGround = JSON.parse(readFileSync(new URL("../../../../../data/osm_ground.json", import.meta.url), "utf8"));

test("the map is mended in a copy: ways a court covers are gone, the way down under the Student Centre is two lanes and ends at its wall", () => {
  const was = JSON.stringify(osm), now = patched(osm), way = (d: OsmGround, id: string) => d.lines.find((l) => l.osm === id);
  for (const id of ["way/1353551645", "way/605399024"]) assert.ok(way(osm, id) && !way(now, id), id);
  const down = way(now, "way/27442395")!;
  assert.equal(down.width, 7);
  assert.deepEqual(down.line.at(-1), worldToLatLon(-166.8, -97.5));
  assert.equal(JSON.stringify(osm), was);
});

test("EEEL's west ramp, steps to OpenStreetMap, is drawn as the ramp it is, its steps only at the foot", () => {
  const [ramp, steps] = patched(osm).lines.filter((l) => l.osm === "way/270494998");
  assert.deepEqual([ramp.highway, steps.highway], ["footway", "steps"]);
  assert.ok(ramp.line.length > 4 && steps.line.every(([lat]) => lat < 51.0805)); // south of z -277
});

test("a crosswalk of OSM that the aerial shows bare is not painted, the next one is", () => {
  const [x, z] = UNPAINTED[0], at = (d: number) => worldToLatLon(x, z + d);
  const { fills } = bakeOsmGround({ areas: [], lines: [{ kind: "road", highway: "residential", line: [at(-30), at(60)] }], trees: [], stops: [], stations: [], trainStops: [], lots: [], props: [],
    crossings: [0, 25].map((d) => ({ at: at(d), style: "zebra", dir: null })) } as never);
  const painted = (d: number) => fills.fillPos.some((y, i, p) => i % 3 === 1 && Math.abs(y - MAP_KINDS.road.y - 0.01) < 1e-6 && Math.hypot(p[i - 1] - x, p[i + 1] - z - d) < 8);
  assert.deepEqual([painted(0), painted(25)], [false, true]);
});
