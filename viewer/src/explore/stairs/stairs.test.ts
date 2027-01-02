import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import type { BoxProp, NavGraph, Prop } from "../../../../schema/floorplan";
import { buffers, parseBin, type FloorParts } from "../../bin.ts";
import type { BuiltFloor } from "../../campus/scene";
import { siteOf } from "../../campus/sites.ts";
import { partitions } from "../indoor/walking/partitions.ts";
import { advance, jump, player, type Player, type World } from "../motion.ts";
import { footing, storey } from "./storey.ts";
import { lid, wallTop, well, wellsOf, without, within, type Well } from "./wells.ts";

const none = { x: 0, z: 0 }, open: World = { move: (x, z, dx, dz) => ({ x: x + dx, z: z + dz }), boom: () => 1 };

/** The player's own eyes: each call turns them to where `line` leads `eye` metres further on, `turn` rad/s at most. `h`: the height of their feet on it. Stopped at an edge they try left and right of it. */
function looker(line: Well["line"], eye: number, turn: number) {
  let on = 1, still = 0, last = { x: 0, z: 0 };
  return (p: Player, h: number, dt: number) => {
    let left = eye, best = Infinity, x = 0, z = 0;
    for (let i = on, end = Math.min(line.length, on + 2); i < end; i++) {
      const [ax, ay, az] = line[i - 1], [bx, by, bz] = line[i], dx = bx - ax, dz = bz - az;
      const t = Math.min(1, Math.max(0, ((p.x - ax) * dx + (p.z - az) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(ax + t * dx - p.x, az + t * dz - p.z);
      if (i < end - 1 && best === Infinity || d < 0.4 && d <= best + 0.05 && Math.abs(ay + t * (by - ay) - h) < 0.3) on = i, best = d, x = ax + t * dx, z = az + t * dz;
    }
    for (let i = on; i < line.length && left > 1e-6; i++) {
      const [bx, , bz] = line[i], l = Math.hypot(bx - x, bz - z) || 1, t = i === line.length - 1 ? left / l : Math.min(1, left / l);
      x += t * (bx - x), z += t * (bz - z), left -= t * l;
    }
    still = Math.hypot(p.x - last.x, p.z - last.z) < 0.5 * dt ? still + dt : Math.max(0, still - dt / 2);
    last = { x: p.x, z: p.z };
    const off = Math.atan2(p.x - x, p.z - z) + (still > 0.1 ? 1.2 * Math.sin(8 * still) : 0) - p.yaw;
    p.yaw += Math.max(-turn * dt, Math.min(turn * dt, Math.atan2(Math.sin(off), Math.cos(off))));
  };
}

/** Hold W from one end of a stair until the other floor is stood on, looking where it leads. Says where it got to when it did not arrive. */
function climb(all: Well[], w: Well, up: boolean, worlds: (floor: string) => World & { clear?(x: number, z: number): boolean } = () => open, fps = 60, keys = ["KeyW"], eye = 0.7, turn = 9) {
  const line = up ? w.line : [...w.line].reverse(), [[ax, , az], [nx, , nz]] = line, [head, end] = line.slice(-2);
  // from the floor before it, on this side of the outer wall
  const { clear = () => true } = worlds(up ? w.from : w.to), k = [0, 0.25, 0.5, 0.75].find((t) => clear(ax + t * (nx - ax), az + t * (nz - az))) ?? 0.9;
  const p = player({ x: ax + k * (nx - ax), z: az + k * (nz - az), bearing: Math.atan2(nx - ax, az - nz) }), goal = up ? w.to : w.from;
  p.pitch = up ? 0 : -0.3;
  const look = looker(line, eye, turn);
  let floor = up ? w.from : w.to, on = storey(all, floor), base = 0, jump = 0, time = 0;
  for (; time < 10; time += 1 / fps) {
    const was = base + p.y;
    look(p, base + p.y + (up ? 0 : w.rise), 1 / fps);
    advance(p, worlds(floor), new Set(keys), none, 1 / fps, true, on);
    jump = Math.max(jump, Math.abs(base + p.y - was));
    const next = on.swap(p);
    if (next) floor = next.to, base += next.by, p.y -= next.by, on = storey(all, floor);
    if (floor === goal && Math.abs(p.y) < 0.1 && [0, 0.25, 0.5, 0.75, 1].some((k) => Math.hypot(p.x - head[0] - k * (end[0] - head[0]), p.z - head[2] - k * (end[2] - head[2])) < 0.4)) return { ok: true, p, time, jump, floor };
  }
  return { ok: false, p, time, jump, floor };
}

const run = (x: number, z: number, rot: number, d = 2.9, w = 1.3) => ({ x, z, rot, w, d, n: 12 });
const pad = (x: number, z: number, w: number, d: number, after: number) => ({ x, z, rot: 0, w, d, after });
const prop = (runs: BoxProp["runs"], pads: BoxProp["pads"]): BoxProp => ({ kind: "stair", x: 0, z: 0, rot: 0, w: 3, d: 6, runs, pads });
// up south on the west side, a landing at the south end, back north on the east side
const back = well(prop([run(-0.7, 0, 0), run(0.7, 0, Math.PI)], [pad(0, 2.1, 2.7, 1.3, 0), pad(0.7, -2.1, 1.3, 1.3, 1)]), "A/1", "A/2", 4);
const above = well(back.prop, "A/2", "A/3", 4);

test("who looks where a stair turns climbs it, and comes down it, without a jolt", () => {
  for (const up of [true, false]) {
    const r = climb([back, above], back, up);
    assert.ok(r.ok, JSON.stringify(r));
    assert.ok(r.jump < 0.1 && r.time < 5, `${r.jump} m at once, ${r.time} s`);
    const { x, z } = r.p;
    for (let i = 0; i < 60; i++) advance(r.p, open, new Set(["KeyW"]), none, 1 / 60, true, storey([back, above], r.floor));
    assert.ok(Math.hypot(r.p.x - x, r.p.z - z) > 2, `stays at ${r.p.x},${r.p.z} came from ${x},${z}`);
  }
});

test("the same way at 30 and 144 frames a second", () => {
  for (const keys of [["KeyW"], ["KeyW", "ShiftLeft"]]) {
    const [a, b] = [30, 144].map((fps) => climb([back, above], back, true, undefined, fps, keys));
    assert.ok(a.ok && b.ok && Math.abs(a.time - b.time) < 0.1, `${a.time} s and ${b.time} s`);
  }
  const at = (fps: number) => {
    const p = player({ x: 0, z: 0, bearing: 0.4 });
    for (let i = 0; i < fps; i++) advance(p, open, new Set(["KeyW"]), none, 1 / fps, true);
    for (let i = 0; i < fps / 2; i++) advance(p, open, new Set(), none, 1 / fps, true);
    return p;
  };
  assert.ok(Math.hypot(at(30).x - at(144).x, at(30).z - at(144).z) < 0.005);
});

test("a stair is entered at its foot or head only, and the hole over it is no way down", () => {
  const low = storey([back, above], "A/1"), high = storey([back, above], "A/2");
  assert.equal(low.ground(-0.7, -1.6, 0), 0); // before the foot
  assert.ok(low.ground(-0.7, -1.2, 0)! > 0);
  assert.equal(low.ground(-0.7, 0.8, 0), null); // the side of the first flight
  assert.equal(low.ground(0.7, 0.8, 0), 0); // under the second one, high enough
  assert.equal(low.ground(-0.7, 1.2, 0), null); // under the top of the first one, too low
  assert.ok(Math.abs(low.ground(-0.7, 0, 1.1)! - 1) < 0.01 && Math.abs(low.ground(0.7, 0, 3)! - 3) < 0.01);
  assert.equal(high.ground(-0.7, -1.6, 0), 0);
  assert.equal(high.ground(0, 2, 0), null); // the hole
  assert.ok(high.ground(0.7, -1.3, 0)! < 0); // down the stair
  // walking at the side of it ends beside it
  const p = player({ x: -2.5, z: 0.3, bearing: Math.PI / 2 });
  for (let i = 0; i < 120; i++) advance(p, open, new Set(["KeyW"]), none, 1 / 60, true, low);
  assert.ok(p.y === 0 && p.x < -1.3, JSON.stringify(p));
});

test("no stair turns the eyes: who holds W and looks elsewhere keeps looking there", () => {
  for (const turned of [0, 0.5, -1.2, Math.PI]) {
    const p = player({ x: -0.7, z: -1.6, bearing: Math.PI + turned }), yaw = p.yaw;
    let high = 0;
    for (let i = 0; i < 180; i++) advance(p, open, new Set(["KeyW"]), none, 1 / 60, true, storey([back], "A/1")), high = Math.max(high, p.y);
    assert.equal(p.yaw, yaw);
    assert.equal(high > 1.5, turned === 0 || turned === 0.5, `${turned} rad aside: ${high} m up`);
  }
});

test("a jump gets one onto the side of a flight and off it again", () => {
  const on = storey([back], "A/1"), walk = (x: number, z: number, bearing: number, y = 0) => {
    const p = Object.assign(player({ x, z, bearing }), { y });
    for (let i = 0; i < 90; i++) {
      if (i === 10) jump(p);
      const feet = p.y + p.lift;
      advance(p, open, new Set(["KeyW"]), none, 1 / 60, true, on);
      assert.ok(p.y + p.lift > feet - 0.15, "falls, and is not put down");
      if (p.lift === 0 && i > 11) break;
    }
    return p;
  };
  const z = -0.3, h = on.ground(-0.7, z, 0.8)!; // 0.8 m up: no step
  assert.ok(h > 0.6 && h < 1.05 && on.ground(-0.7, z, 0) == null);
  assert.ok(Math.abs(walk(-1.8, z, Math.PI / 2).y - h) < 0.01);
  const off = walk(-0.9, z, -Math.PI / 2, h);
  assert.ok(off.y === 0 && off.lift === 0 && off.x < -1.4, JSON.stringify(off));
});

test("a stair of three flights comes out on a floor as wide as the landing under it", () => {
  const south = (after: number) => pad(0, 2.1, 2.7, 1.3, after), north = pad(0, -2.1, 2.7, 1.3, 1);
  const three = well(prop([run(-0.7, 0, 0), run(0.7, 0, Math.PI), run(-0.7, 0, 0)], [south(0), north, { ...south(2), x: -0.7, w: 1.3 }]), "A/1", "A/2", 4);
  const { ground } = storey([three], "A/2");
  assert.equal(ground(0.7, 2.1, 0), 0); // before the foot of the next stair up
  assert.equal(ground(0, -2.1, 0), null); // over the landing at the other end
  // a landing as low, but on the way: a short flight, then a long one straight on
  const straight = well(prop([{ ...run(0, -2, 0, 1.5), n: 5 }, run(0, 1.75, 0, 3.5)], [pad(0, -0.6, 1.3, 1.2, 0)]), "A/1", "A/2", 4);
  assert.ok(straight.slopes[0].head < 1.5);
  assert.equal(storey([straight], "A/2").ground(0, -0.6, 0), null);
});

test("a hole is cut out of a slab and nothing else", () => {
  const slab: [number, number][] = [[-5, -5], [5, -5], [5, 5], [-5, 5]], left = without([slab], back.holes);
  const area = (r: [number, number][]) => Math.abs(r.reduce((s, [x, z], i) => s + x * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * z, 0)) / 2;
  assert.ok(left.every((r) => r.length > 2));
  for (let x = -4.9; x < 5; x += 0.37) for (let z = -4.9; z < 5; z += 0.37)
    assert.equal(left.some((r) => within(r, x, z)), !back.holes.some((h) => within(h, x, z)), `${x} ${z}`);
  assert.ok(100 - left.reduce((s, r) => s + area(r), 0) > 8);
});

const DATA = new URL("../../../../data/", import.meta.url), baked = existsSync(new URL("props.json", DATA)) && existsSync(new URL("graph/MS.json", DATA));
test("every stair of the main campus is walked up and down by who looks where it leads", { skip: !baked && "needs the baked data" }, () => {
  const read = (f: string) => JSON.parse(readFileSync(new URL(f, DATA), "utf8"));
  const props: Record<string, Prop[]> = read("props.json"), missed: string[] = [], stuck: string[] = [];
  let count = 0, slowest = 0;
  for (const file of readdirSync(new URL("graph/", DATA))) {
    const code = file.replace(".json", ""), bin = new URL(`bin/${code}.floors.bin`, DATA);
    if (siteOf(code) || process.env.ONLY && !process.env.ONLY.split(" ").includes(code) || !existsSync(bin)) continue;
    const all = wellsOf(read(`graph/${file}`) as NavGraph, (id) => (props[id] ?? []).filter((p): p is BoxProp => p.kind === "stair"));
    const buf = new Uint8Array(gunzipSync(readFileSync(bin))).buffer, { head, body } = parseBin<FloorParts>(buf);
    const ids = parseBin<{ floors: { id: string }[] }>(new Uint8Array(gunzipSync(readFileSync(new URL(`bin/${code}.bin`, DATA)))).buffer).head.floors.map((f) => f.id);
    const hulls = new Map<string, ReturnType<typeof partitions>>();
    const hull = (id: string) => hulls.get(id) ?? hulls.set(id, (() => {
      const walls: number[] = [];
      for (const p of head.floors[ids.indexOf(id)]?.parts ?? []) if (p.mat === "shell") {
        const { pos } = buffers(buf, body, p);
        for (let i = 0; i < pos.length; i += 6) for (let k = 0; k < 4; k++) walls.push(p.o[k % 2 ? 2 : 0] + p.s[k % 2 ? 2 : 0] * pos[i + k] / 32767);
      }
      return partitions({ id, walls: Float32Array.from(walls), shell: 0 } as unknown as BuiltFloor, []);
    })()).get(id)!;
    for (const w of all) for (const up of [true, false]) {
      count++;
      const walk = (eye: number, turn: number) => climb(all, w, up, (id) => ({ ...hull(id).world, clear: hull(id).clear }), 60, ["KeyW"], eye, turn);
      let r = walk(0.7, 6); // most stairs let anyone through; on the two tightest (CC, MH) one looks closer, or turns quicker
      if (!r.ok) r = walk(0.4, 6);
      if (!r.ok) r = walk(1, 9);
      if (r.ok) slowest = Math.max(slowest, r.time);
      const at = `${w.from} ${up ? "up" : "down"} at ${w.prop.x},${w.prop.z}${w.prop.guess ? " (guess)" : ""}`;
      if (!r.ok) missed.push(`${at}: stopped at ${r.p.x.toFixed(2)},${r.p.z.toFixed(2)} height ${r.p.y.toFixed(2)} on ${r.floor}`);
      else {
        const to = footing(storey(all, r.floor), hull(r.floor).clear, r.p), far = Math.hypot(to.x - r.p.x, to.z - r.p.z);
        if (far > 1) console.log(`${at}: arrives ${far.toFixed(1)} m from the floor`);
        if (!hull(r.floor).clear(to.x, to.z)) missed.push(`${at}: arrives outside the outer wall`);
        // on from there some way: along the floor, or up or down the next stair. Outer walls left out
        const on = storey(all, r.floor);
        const leaves = Array.from({ length: 16 }, (_, k) => k * Math.PI / 8).some((yaw) => {
          const q = { ...r.p, yaw };
          for (let i = 0; i < 90; i++) advance(q, open, new Set(["KeyW"]), none, 1 / 60, true, on);
          return Math.hypot(q.x - r.p.x, q.z - r.p.z) > 0.8;
        });
        if (!leaves) stuck.push(`${at}: stands still at ${r.p.x.toFixed(2)},${r.p.z.toFixed(2)}`);
      }
    }
  }
  console.log(`${count - missed.length} of ${count} walks arrive, the slowest in ${slowest.toFixed(1)} s\n${missed.join("\n")}\n${stuck.length} arrive with no way on\n${stuck.join("\n")}`);
  assert.deepEqual(missed, []);
  assert.deepEqual(stuck, []);
});

test("walls of the rooms under a stair end below its steps; beside it, and under any other stair, they stay whole", () => {
  const prop: BoxProp = { kind: "stair", x: 0, z: 0, rot: 0, w: 6, d: 8, runs: [{ x: -2, z: 0, rot: 0, w: 2, d: 8, n: 20 }], tiers: [{ x: 1, z: 0, rot: 0, w: 4, d: 8, n: 6, beside: 0 }] };
  const top = wallTop([well(prop, "A", "B", 4)])!;
  assert.ok(Math.abs(top(-2, 0) - 1.75) < 0.01 && Math.abs(top(1, 2) - 2.75) < 0.01);
  assert.equal(top(4, 0), Infinity);
  assert.equal(wallTop([well({ ...prop, tiers: undefined }, "A", "B", 4)]), undefined);
});

test("over an open stairwell only the map's flat treads are left out, not a door or a rail at it", () => {
  const hole: [number, number][] = [[0, 0], [2, 0], [2, 4], [0, 4]];
  assert.deepEqual(["tread", "tread_edge", "door", "handrail", "step", "shaft"].map((k) => lid(k, 1, 1, [hole])), [true, true, false, false, false, false]);
  assert.equal(lid("tread", 3, 1, [hole]), false);
});
