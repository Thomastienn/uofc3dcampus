import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { lineWidth, project, type OsmGround } from "../osmGround.ts";
import { segDist } from "../placing.ts";
import { terrain } from "../terrain.ts";
import { CLEAR, CONTACT, GAUGE, headAt, MESSENGER, railway, resample, STEP, TIE, wires } from "./line.ts";
import { STATIONS } from "./survey.ts";

const read = (f: string) => JSON.parse(readFileSync(new URL(`../../../../../data/${f}`, import.meta.url), "utf8"));
const doc: OsmGround = read("osm_ground.json"), ground = terrain(read("terrain.json")), r = railway(doc, ground);
const mains = r.tracks.filter((t) => t.main), at = headAt(r.tracks);
const points = (p: number[]) => Array.from({ length: p.length / 3 }, (_, i) => p.slice(3 * i, 3 * i + 3));

const near = (a: number, b: number, by = 0.005) => assert.ok(Math.abs(a - b) <= by, `${a} is not ${b}`);

describe("the Red Line's track", () => {
  it("has two tracks past campus, one per direction, and its crossovers", () => {
    assert.equal(mains.filter((t) => t.bed.length * STEP > 1500).length, 2);
    assert.equal(r.tracks.length - mains.length, 4);
    assert.deepEqual([GAUGE, TIE], [1.435, 0.68]);
  });
  it("is resampled at even steps", () => {
    const p = resample([[0, 0], [3, 0], [3, 5]]);
    assert.deepEqual(p, [[0, 0], [2, 0], [3, 1], [3, 3], [3, 5]]);
  });
  it("climbs no steeper than a train can, over the bridge too", () => {
    for (const { p } of mains) for (let i = 5; i < p.length; i += 3) assert.ok(Math.abs(p[i] - p[i - 3]) / STEP < 0.07);
  });
  it("is level with the station models' rails along the platforms", () => {
    for (const s of STATIONS) for (const { p } of mains) for (const [x, z, y] of points(p))
      if (segDist([x, z], [s.a, s.b, 0]) < 8) near(y, ground.y(...project(s.at)) + s.rail, 0.05);
  });
  it("gives the trains the rail heads", () => {
    const [x, z, y] = mains[0].p.slice(300, 303);
    near(at(x + 0.5, z)!.y, y, 0.05);
    assert.equal(at(x + 40, z), undefined);
  });
});

describe("the overhead line", () => {
  const roads = doc.lines.filter((l) => l.kind === "road").flatMap((l) => { const p = l.line.map(project); return p.slice(1).map((b, i): [typeof b, typeof b, number] => [p[i], b, lineWidth(l) / 2]); });
  it("stands no pole on a road or a track, no barrier across either, and each pole holds a wire", () => {
    const spots = [...r.poles.map((q) => [q.x, q.z, 0]), ...r.barriers.flatMap((b) => Array.from({ length: b.length / 2 }, (_, i) => [b[2 * i], b[2 * i + 1], 1]))] as [number, number, number][];
    for (const [x, z, into] of spots) {
      const p: [number, number] = [x, z];
      assert.ok(at(...p, 20)!.d > CLEAR - 0.05);
      assert.equal(roads.some((s) => segDist(p, s) < s[2] - into), false);
    }
    assert.ok(r.poles.length > 80);
    assert.equal(r.poles.every((q) => q.arms.length), true);
  });
  it("runs the contact wire 5 m over the rail heads, over the track, with nothing lower", () => {
    const w = wires(r);
    let low = 0;
    for (let i = 0; i < w.length; i += 3) {
      const h = at(w[i], w[i + 2], 9)!, up = w[i + 1] - h.y;
      assert.ok(up > CONTACT - 0.1);
      if (up < CONTACT + 0.02 && h.d < 0.5) low++;
    }
    assert.ok(low > 800);
    assert.ok(MESSENGER > CONTACT);
  });
});
