import assert from "node:assert/strict";
import { test } from "node:test";
import { inside } from "../../geometry.ts";
import type { P } from "./dressing.ts";
import { CAFE_COUNTER, GLASS, library } from "./library.ts";
import { GALLERY_260, ROOM_150, ROOM_151 } from "./libraryLayout.ts";

// props.json, TFDL/F01 (and F02 for the stair): doors, the stair 151Y (as its end points), the entrance.
const doors: P[] = [[-17.91, 27.88], [-15.97, 32.53], [-14.15, 36.9], [-6.16, 29.2], [-27.06, 43.31]];
const entrance: P = [-6.1, 59.17];
const stair: P[] = [[-15.4, 50.1], [-9.18, 51.52], [-2.9, 52.9]];

const near = (a: P, b: P) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const cross = (o: P, a: P, b: P) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
const edges = (r: P[]) => r.map((p, i): [P, P] => [p, r[(i + 1) % r.length]]);
const crosses = ([a, b]: [P, P], [c, d]: [P, P]) => cross(a, b, c) * cross(a, b, d) < 0 && cross(c, d, a) * cross(c, d, b) < 0;
const overlap = (a: P[], b: P[]) => a.some((p) => inside(p, b)) || b.some((p) => inside(p, a)) || edges(a).some((e) => edges(b).some((f) => crosses(e, f)));
function distToLine(p: P, line: P[]) {
  return Math.min(...line.slice(1).map((b, i) => {
    const a = line[i], l2 = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2, t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l2));
    return near(p, [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
  }));
}
// columns (under 0.9 m across) may stand on the glass and on the gallery edge
const small = (o: P[]) => Math.max(...o.map((v) => near(v, o[0]))) < 0.9;
const floor = (level: number) => library.obstacles(level).filter((o) => o !== CAFE_COUNTER && !small(o));

test("no obstacle stands on a door, the stair or the entrance", () => {
  for (const level of [0, 4]) for (const o of library.obstacles(level)) {
    for (const p of [...doors, entrance, ...stair]) assert.ok(!inside(p, o) && o.every((v) => near(v, p) > 0.6), `obstacle at ${o[0]} covers ${p}`);
  }
});

test("obstacles stay inside the glass and do not touch it", () => {
  for (const o of floor(0)) for (const v of o) {
    assert.ok(distToLine(v, GLASS) > 0.25, `${v} is at the glass`);
  }
});

test("obstacles do not overlap each other", () => {
  for (const level of [0, 4]) {
    const list = library.obstacles(level);
    list.forEach((a, i) => list.slice(i + 1).forEach((b) => assert.ok(!overlap(a, b), `level ${level}: ${a[0]} meets ${b[0]}`)));
  }
});

test("furniture stands on its floor: floor 01 in rooms 151 and 150, floor 02 in gallery 260", () => {
  for (const o of floor(0)) assert.ok(o.every((v) => inside(v, ROOM_151) || inside(v, ROOM_150)), `floor 01 obstacle at ${o[0]} leaves the rooms ${JSON.stringify(o.map((v) => v.map(Math.round)))}`);
  for (const o of floor(4)) assert.ok(o.every((v) => inside(v, GALLERY_260) || distToLine(v, GLASS) < 4), `floor 02 obstacle at ${o[0]} leaves the gallery`);
});
