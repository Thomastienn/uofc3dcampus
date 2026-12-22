import * as THREE from "three";
import type { BBox, Color, Floor, PathCommand, Point } from "../../schema/floorplan";

/** Page points -> world metres: world = origin + R(rot) * pt * mpp (x east, y south). */
export interface Xform {
  mpp: number;
  origin: [number, number];
  /** Radians, clockwise on the map. Only raster plans fitted to OSM are not north-up. */
  rot?: number;
}

export function toWorld(x: Xform, px: number, py: number): [number, number] {
  const c = Math.cos(x.rot ?? 0), s = Math.sin(x.rot ?? 0);
  return [x.origin[0] + (c * px - s * py) * x.mpp, x.origin[1] + (s * px + c * py) * x.mpp];
}

export const CONTEXT = new Set(["road", "sidewalk", "parking", "property_boundary", "neighbour_building"]);
/** Map furniture on layer-less PDFs that the parser did not tag as annotations. */
export const FURNITURE = /Title|Legend|Scale Bar|North Arrow|^Text [12]$/;

/** Primitive id -> what it is on this floor ("space", feature kind, "halo", "label", "annotation"). */
export function roles(floor: Floor): Map<string, string> {
  const r = new Map<string, string>();
  const set = (ids: (string | null | undefined)[], role: string) => {
    for (const i of ids) if (i) r.set(i, role);
  };
  for (const s of floor.spaces) {
    set(s.shapeIds, "space");
    set(s.haloIds ?? [], "halo");
    set([s.labelId], "label");
  }
  for (const f of floor.features) {
    set(f.shapeIds, f.kind);
    set([f.labelId], "label");
  }
  const a = floor.annotations;
  set([a.title.primitiveId, a.copyright?.primitiveId, a.logo?.primitiveId], "annotation");
  set(a.scaleBar?.primitiveIds ?? [], "annotation");
  set(a.northArrow?.primitiveIds ?? [], "annotation");
  set(a.mapFrame?.primitiveIds ?? [], "annotation");
  return r;
}

/** Union bbox of the given primitive ids, or null if none found. */
export function unionBBox(floor: Floor, ids: Set<string>): BBox | null {
  let b: BBox | null = null;
  for (const p of floor.primitives) {
    if (!ids.has(p.id)) continue;
    const q = p.bbox;
    b = b ? [Math.min(b[0], q[0]), Math.min(b[1], q[1]), Math.max(b[2], q[2]), Math.max(b[3], q[3])] : [...q];
  }
  return b;
}

const CURVE_STEPS = 6;

/** PDF colours are sRGB; vertex colours must be linear. */
function linear(c: Color): [number, number, number] {
  const k = new THREE.Color().setRGB(c[0], c[1], c[2], THREE.SRGBColorSpace);
  return [k.r, k.g, k.b];
}

/** Flatten path commands into polylines. Closed rings end with a copy of their first point. */
export function rings(cmds: PathCommand[]): Point[][] {
  const out: Point[][] = [];
  let cur: Point[] = [];
  for (const c of cmds) {
    switch (c[0]) {
      case "M":
        if (cur.length > 1) out.push(cur);
        cur = [[c[1], c[2]]];
        break;
      case "L":
        cur.push([c[1], c[2]]);
        break;
      case "C": {
        const [x0, y0] = cur[cur.length - 1] ?? [c[1], c[2]];
        for (let i = 1; i <= CURVE_STEPS; i++) {
          const t = i / CURVE_STEPS, u = 1 - t;
          const a = u * u * u, b = 3 * u * u * t, d = 3 * u * t * t, e = t * t * t;
          cur.push([a * x0 + b * c[1] + d * c[3] + e * c[5], a * y0 + b * c[2] + d * c[4] + e * c[6]]);
        }
        break;
      }
      case "Z":
        if (cur.length > 1) {
          cur.push(cur[0]);
          out.push(cur);
        }
        cur = cur.length ? [cur[0]] : [];
        break;
    }
  }
  if (cur.length > 1) out.push(cur);
  return out;
}

export function inside([x, y]: Point, ring: Point[]): boolean {
  let hit = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit;
  }
  return hit;
}

/** Triangulate rings as one filled region; a ring inside an odd number of others is a hole. */
export function triangulate(rs: Point[][]): Point[][] {
  const closed = rs
    .map((r) => (r.length > 1 && r[0][0] === r[r.length - 1][0] && r[0][1] === r[r.length - 1][1] ? r.slice(0, -1) : r))
    .filter((r) => r.length >= 3);
  const depth = closed.map((r, i) => closed.filter((o, j) => j !== i && inside(r[0], o)).length);
  const tris: Point[][] = [];
  closed.forEach((outer, i) => {
    if (depth[i] % 2) return;
    const holes = closed.filter((h, j) => depth[j] === depth[i] + 1 && inside(h[0], outer));
    const v = (r: Point[]) => r.map(([x, y]) => new THREE.Vector2(x, y));
    const all = [outer, ...holes].flat();
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(v(outer), holes.map(v))) tris.push([all[a], all[b], all[c]]);
  });
  return tris;
}

/** Accumulates flat fills, line segments and vertical walls in world space. */
export class Batch {
  fillPos: number[] = [];
  fillCol: number[] = [];
  linePos: number[] = [];
  lineCol: number[] = [];
  /** One wall per segment: ax, az, bx, bz, y0, y1 (expanded to quads by wallQuads). */
  wallSeg: number[] = [];

  private x: Xform;
  constructor(x: Xform) {
    this.x = x;
  }

  private w([px, py]: Point): [number, number] {
    return toWorld(this.x, px, py);
  }

  fill(rs: Point[][], y: number, color: Color) {
    const c = linear(color);
    for (const tri of triangulate(rs))
      for (const p of tri) {
        const [wx, wz] = this.w(p);
        this.fillPos.push(wx, y, wz);
        this.fillCol.push(...c);
      }
  }

  stroke(rs: Point[][], y: number, color: Color) {
    const c = linear(color);
    for (const r of rs)
      for (let i = 1; i < r.length; i++) {
        const [ax, az] = this.w(r[i - 1]), [bx, bz] = this.w(r[i]);
        this.linePos.push(ax, y, az, bx, y, bz);
        this.lineCol.push(...c, ...c);
      }
  }

  walls(r: Point[], y0: number, y1: number) {
    for (let i = 1; i < r.length; i++) this.wallSeg.push(...this.w(r[i - 1]), ...this.w(r[i]), y0, y1);
  }
}

/** Wall segments (ax, az, bx, bz, y0, y1) -> two triangles each, xyz positions, same array type. */
export function wallQuads<T extends Float32Array | Int16Array>(seg: T): T {
  const out = new (seg.constructor as new (n: number) => T)((seg.length / 6) * 18);
  for (let i = 0, o = 0; i < seg.length; i += 6, o += 18) {
    const [ax, az, bx, bz, y0, y1] = seg.subarray(i, i + 6);
    out.set([ax, y0, az, bx, y0, bz, bx, y1, bz, ax, y0, az, bx, y1, bz, ax, y1, az], o);
  }
  return out;
}

/** Unit normals (xyz floats) in 4 bytes each instead of 12: normalized int8 xyz and a spare byte, as GPUs want 4-byte steps. */
export function packNormals(n: ArrayLike<number>): Int8Array {
  const out = new Int8Array((n.length / 3) * 4);
  for (let i = 0, o = 0; i < n.length; i += 3, o += 4) for (let c = 0; c < 3; c++) out[o + c] = Math.round(n[i + c] * 127);
  return out;
}

/** Quantize to normalized int16 per axis; `axis[i % axis.length]` says which xyz axis value i is on. */
export function quantize(v: number[], axis: number[]) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  v.forEach((x, i) => {
    const a = axis[i % axis.length];
    lo[a] = Math.min(lo[a], x);
    hi[a] = Math.max(hi[a], x);
  });
  const o = lo.map((l, a) => (l + hi[a]) / 2), s = lo.map((l, a) => Math.max((hi[a] - l) / 2, 1e-6));
  const q = Int16Array.from(v, (x, i) => Math.round(((x - o[axis[i % axis.length]]) / s[axis[i % axis.length]]) * 32767));
  return { q, o, s };
}

/** Instanced meshes (map, props) are split into CELL-metre squares, each with its own bounding sphere, so the camera culls the squares it cannot see. */
export const CELL = 300;
export const cell = (x: number, z: number, size = CELL) => `${Math.floor(x / size)},${Math.floor(z / size)}`;
