// Gives the glass of High's building models its panes (panes.ts) and rooms (spaces.ts): the sheets are cut along the panes, and each corner
// says where on its pane and in its room it lies, for the shader in glass.ts.
import * as THREE from "three";
import { paced, type Steps } from "../../../paced.ts";
import { findPanes, GLASS, type Part, type Sheet, type V3 } from "./panes.ts";
import { hash, rooms } from "./spaces.ts";

/** The bars a model can have, by the frame colour the shader draws where there is none (rooms.ts FRAMES_GLSL). */
const FRAMES = ["cf_mullion_black", "cf_mullion_silver", "cf_mullion_bronze", "cf_trim_white"];

/** What is cut of one mesh: corners as three numbers saying which old ones they lie between, and what each says. */
export interface Cut { from: number[]; share: number[]; pane: number[]; room: number[]; id: number[]; index: number[] }

/** The part of a triangle inside a pane, as [u, v, w0, w1, w2] corners. */
function clip(tri: number[][], u0: number, u1: number, v0: number, v1: number) {
  let p = tri;
  for (const [k, lim, s] of [[0, u0, 1], [0, u1, -1], [1, v0, 1], [1, v1, -1]]) {
    const out: number[][] = [];
    p.forEach((a, i) => {
      const b = p[(i + 1) % p.length], da = s * (a[k] - lim), db = s * (b[k] - lim);
      if (da >= -1e-5) out.push(a);
      if ((da > 1e-5 && db < -1e-5) || (da < -1e-5 && db > 1e-5)) out.push(a.map((x, j) => x + ((b[j] - x) * da) / (da - db)));
    });
    p = out;
    if (p.length < 3) return [];
  }
  return p;
}

const area = (p: number[][]) => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - a[1] * b[0]; }, 0)) / 2;

/** The glass of `parts` cut into panes, by part. `seed`: the building's. */
export function* cutGlass(parts: Part[], seed: number): Steps<Map<number, Cut>> {
  const sheets = yield* findPanes(parts);
  const behind = rooms(sheets, seed), out = new Map<number, Cut>();
  const count = FRAMES.map((f) => parts.filter((p) => p.mat === f).reduce((s, p) => s + p.index.length, 0) * (f === "cf_trim_white" ? 0.05 : 1)); // white is on much that is no frame
  const frame = Math.max(0, count.indexOf(Math.max(...count)));
  const dot = (p: V3, q: V3) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], cm = (m: number) => Math.max(-32767, Math.min(32767, Math.round(m * 100)));
  let done = 0;
  const one = (s: Sheet) => {
    const { pos, index } = parts[s.part];
    let c = out.get(s.part);
    if (!c) out.set(s.part, (c = { from: [], share: [], pane: [], room: [], id: [], index: [] }));
    s.panes.forEach((p, i) => {
      const r = behind.get(p), seed1 = Math.floor(256 * hash(seed, s.d * 100, p.u0 * 100, p.v0 * 100, i));
      const polys: { o: number[]; poly: number[][] }[] = [];
      for (const t of s.tris) {
        const o = [0, 1, 2].map((k) => index[3 * t + k]), q = o.map((j) => [pos[3 * j], pos[3 * j + 1], pos[3 * j + 2]] as V3);
        const poly = clip(q.map((x, k) => [dot(x, s.t), dot(x, s.b), +(k === 0), +(k === 1), +(k === 2)]), p.u0, p.u1, p.v0, p.v1);
        if (poly.length > 2) polys.push({ o, poly });
      }
      // a pane that is all glass needs its four corners only
      const whole = polys.reduce((a, { poly }) => a + area(poly), 0) > 0.99 * (p.u1 - p.u0) * (p.v1 - p.v0);
      if (whole && polys.length > 1) {
        const all = polys.flatMap(({ o, poly }) => poly.map((q) => ({ o, q })));
        const four = [[p.u0, p.v0], [p.u1, p.v0], [p.u1, p.v1], [p.u0, p.v1]].map(([u, v]) => all.reduce((m, x) => (Math.abs(x.q[0] - u) + Math.abs(x.q[1] - v) < Math.abs(m.q[0] - u) + Math.abs(m.q[1] - v) ? x : m)));
        put(four.map((f) => f.o), four.map((f) => f.q));
      } else for (const { o, poly } of polys) put(poly.map(() => o), poly);
      function put(olds: number[][], poly: number[][]) {
        const base = c!.from.length / 3;
        poly.forEach(([u, v, ...w], k) => {
          c!.from.push(...olds[k]), c!.share.push(...w);
          c!.pane.push(cm(u - p.u0), cm(v - p.v0), cm(p.u1 - p.u0), cm(p.v1 - p.v0));
          c!.room.push(...(r ? [cm(u - r.u0), cm(v - r.v0), cm(r.u1 - r.u0), cm(r.v1 - r.v0)] : [0, 0, 0, 0]));
          c!.id.push(seed1, r?.seed ?? 0, p.bars + 16 * frame, r?.storey ?? 0);
        });
        for (let k = 2; k < poly.length; k++) c!.index.push(base, base + k - 1, base + k);
      }
    });
  };
  for (const s of sheets) {
    one(s);
    if ((done += s.panes.length) > 200) (done = 0), yield;
  }
  return out;
}

/** A mesh's geometry with only what `c` cut out of it. */
export function recut(g: THREE.BufferGeometry, c: Cut) {
  const n = c.from.length / 3, out = new THREE.BufferGeometry();
  for (const [name, a] of Object.entries(g.attributes) as [string, THREE.BufferAttribute][]) {
    const k = a.itemSize, from = a.array, to = new (from.constructor as new (n: number) => THREE.TypedArray)(n * k), whole = !(from instanceof Float32Array);
    for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) {
      const v = [0, 1, 2].reduce((s, t) => s + c.share[3 * i + t] * from[c.from[3 * i + t] * k + j], 0);
      to[i * k + j] = whole ? Math.round(v) : v;
    }
    out.setAttribute(name, new THREE.BufferAttribute(to, k, a.normalized));
  }
  out.setAttribute("cfPaneAt", new THREE.BufferAttribute(Int16Array.from(c.pane), 4));
  out.setAttribute("cfRoomAt", new THREE.BufferAttribute(Int16Array.from(c.room), 4));
  out.setAttribute("cfPaneId", new THREE.BufferAttribute(Uint8Array.from(c.id), 4));
  out.setIndex(new THREE.BufferAttribute(Uint32Array.from(c.index), 1));
  return out;
}

/** The glass materials seen, which the shader draws by pane while High is on. */
const seen = new Set<THREE.Material>();
/** Cut the glass of a building just loaded (exterior.ts) into panes on High (`by`), and draw it so; on the other levels as before. */
export async function windows(root: THREE.Object3D, by: boolean) {
  const meshes: THREE.Mesh[] = [];
  root.traverse((o) => (o as THREE.Mesh).isMesh && !Array.isArray((o as THREE.Mesh).material) && meshes.push(o as THREE.Mesh));
  const glass = meshes.filter((m) => GLASS.test((m.material as THREE.Material).name));
  for (const m of glass) seen.add(m.material as THREE.Material);
  for (const m of seen) if (!!m.defines?.CF_PANES !== by) {
    if (by) (m.defines ??= {}).CF_PANES = 1;
    else delete m.defines!.CF_PANES;
    m.needsUpdate = true;
  }
  if (!by || !glass.length) return;
  const parts = meshes.map((m) => ({ pos: m.geometry.attributes.position.array, index: m.geometry.index!.array, mat: (m.material as THREE.Material).name }));
  const cuts = await paced(cutGlass(parts, parts.reduce((s, p) => s + p.index.length, 0)), { hurry: true }, "panes");
  for (const [i, c] of cuts) {
    const old = meshes[i].geometry;
    meshes[i].geometry = recut(old, c);
    old.dispose();
  }
}
