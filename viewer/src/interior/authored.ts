// Authored interiors: data/interiors/<area>.json, one entry per place of data/places.json, each item and sign placed by
// hand from references (guide: local/redo/INDOOR_AUTHORING.md). A place without an entry gets no props, only its map label.
// Pure: bake.ts turns the entries into props.json items, scripts/indoor.ts shows them for authoring.
import type { Floor, ItemProp, Point, Prop, SignProp } from "../../../schema/floorplan";
import { inside, toWorld, type Xform } from "../geometry.ts";
import type { Place } from "../map/places/places.ts";

/** A source the author viewed: what it shows (and roughly where the photo was taken from). */
export interface Ref { url: string; shows: string }
/** Room frame: a parent at world `origin` (m) turned `rot` degrees about the vertical, like a three.js group's rotation.y:
 *  local +x is world (cos, -sin), local +z world (sin, cos). scripts/indoor.ts --init suggests one per room. */
export interface RoomFrame { origin: Point; rot: number }
/** One model at local (x, z) m, its front (+z of the glb) turned rot degrees from local +z; y m above the floor;
 *  w, h, d scale it along its own x, y, z (metres for "paint", a 1 m box); c tints it "#rrggbb"; n copies `step` m apart
 *  along its own x; loose: may leave the room (venue models past the plan's room outline, items in a corridor). */
export interface AuthoredItem {
  model: string; x: number; z: number; rot?: number; y?: number; w?: number; h?: number; d?: number; c?: string;
  n?: number; step?: number; loose?: boolean;
  /** Indexes into the place's refs that back this item (default: all of them). */
  refs?: number[];
  note?: string;
}
/** A name board as seen on site: text, local (x, z), facing rot degrees, bottom y m up, w m wide, ground colour c. */
export interface AuthoredSign { text: string; x: number; z: number; rot?: number; y: number; w: number; c?: string; refs?: number[] }
export interface AuthoredPlace {
  /** data/places.json id. */
  id: string;
  /** Floor id and room label (a Space.label), when places.json has none or the props stand in another room. */
  floor?: string;
  room?: string;
  frame: RoomFrame;
  refs: Ref[];
  items: AuthoredItem[];
  signs?: AuthoredSign[];
  notes?: string;
}
export interface InteriorFile { area: string; places: AuthoredPlace[] }
/** Footprint of a model in its own frame: x and z bounds, m. */
export type Bounds = { min: number[]; max: number[] };

/** Lowest top (m) an item may have: campus/plan/plans.ts lays the selected floor's plan, opaque room fills, at y 0.12. */
export const MIN_TOP = 0.14;
const r2 = (v: number) => Math.round(v * 100) / 100;
const rad = (deg = 0) => (deg * Math.PI) / 180;
const area = (r: Point[]) => Math.abs(r.reduce((s, [x, z], i) => s + x * r[(i + 1) % r.length][1] - r[(i + 1) % r.length][0] * z, 0)) / 2;

/** Local frame point to world. */
export function toFrame(f: RoomFrame, x: number, z: number): Point {
  const c = Math.cos(rad(f.rot)), s = Math.sin(rad(f.rot));
  return [f.origin[0] + x * c + z * s, f.origin[1] - x * s + z * c];
}
/** World point to the local frame. */
export function fromFrame(f: RoomFrame, [wx, wz]: Point): Point {
  const c = Math.cos(rad(f.rot)), s = Math.sin(rad(f.rot)), dx = wx - f.origin[0], dz = wz - f.origin[1];
  return [dx * c - dz * s, dx * s + dz * c];
}

/** The room an entry's props stand in: its `room` label (largest such space), else the smallest space holding the place's
 *  point. World polygon, or null. */
export function roomOf(floor: Floor, x: Xform, e: Pick<AuthoredPlace, "room">, p: Place | undefined) {
  const spaces = floor.spaces.filter((s) => s.polygon.length > 2).map((s) => ({ s, poly: s.polygon.map((q) => toWorld(x, q[0], q[1])) }));
  const pick = e.room
    ? spaces.filter((o) => o.s.label === e.room).sort((a, b) => area(b.poly) - area(a.poly))[0]
    : p && p.precision !== "building" ? spaces.filter((o) => inside([p.x, p.z], o.poly)).sort((a, b) => area(a.poly) - area(b.poly))[0] : undefined;
  return pick ?? null;
}

/** The floor an entry is on. */
export const floorOf = (e: AuthoredPlace, places: Map<string, Place>) => e.floor ?? places.get(e.id)?.floorId ?? null;

/** Every entry by its place: errors for what bake cannot place (unknown place, floor or model, a place twice, no refs, a
 *  bad ref index). Files are checked together, so one place cannot be authored in two areas. */
export function checkInteriors(files: Record<string, InteriorFile>, places: Map<string, Place>, models: Map<string, Bounds>) {
  const errors: string[] = [], seen = new Map<string, string>();
  for (const [file, doc] of Object.entries(files))
    for (const e of doc.places ?? []) {
      const at = `${file} ${e.id}`;
      if (seen.has(e.id)) errors.push(`${at}: also in ${seen.get(e.id)}`);
      seen.set(e.id, file);
      if (!places.has(e.id)) errors.push(`${at}: no such place id in data/places.json`);
      if (!floorOf(e, places)) errors.push(`${at}: places.json has no floor for it, give "floor"`);
      if (!e.frame || e.frame.origin?.length !== 2 || typeof e.frame.rot !== "number") errors.push(`${at}: frame { origin: [x, z], rot } missing`);
      if (!e.refs?.length || e.refs.some((r) => !r.url || !r.shows)) errors.push(`${at}: needs refs [{ url, shows }]`);
      for (const [i, it] of [...(e.items ?? []), ...(e.signs ?? [])].entries()) {
        if ("model" in it && !models.has(it.model)) errors.push(`${at} item ${i}: unknown model ${it.model}`);
        if (it.refs?.some((k) => !e.refs?.[k])) errors.push(`${at} item ${i}: refs index out of range`);
        if ([it.x, it.z].some((v) => typeof v !== "number" || !isFinite(v))) errors.push(`${at} item ${i}: x, z must be numbers`);
      }
    }
  return errors;
}

/** World corners of an item's footprint (each of its n copies), shrunk by 5 cm. */
export function footprint(it: AuthoredItem, f: RoomFrame, b: Bounds): Point[][] {
  const n = it.n ?? 1, r = rad(it.rot), sw = it.w ?? 1, sd = it.d ?? 1;
  const [x0, x1] = [b.min[0] * sw + 0.05, b.max[0] * sw - 0.05], [z0, z1] = [b.min[2] * sd + 0.05, b.max[2] * sd - 0.05];
  return Array.from({ length: n }, (_, i) => {
    const o = (i - (n - 1) / 2) * (it.step ?? 0);
    return ([[x0, z0], [x1, z0], [x1, z1], [x0, z1]] as Point[]).map(([a, c]) => {
      const u = a + o; // along the item's own x, then its turn in the room frame
      return toFrame(f, it.x + u * Math.cos(r) + c * Math.sin(r), it.z - u * Math.sin(r) + c * Math.cos(r));
    });
  });
}

/** Props of the entries on this floor, and warnings for items whose footprint leaves their room (unless loose) or whose top
 *  stays under the plan overlay (MIN_TOP). */
export function authoredProps(floor: Floor, x: Xform, entries: AuthoredPlace[], places: Map<string, Place>, models: Map<string, Bounds>) {
  const props: Prop[] = [], warnings: string[] = [];
  for (const e of entries.filter((e) => floorOf(e, places) === floor.id)) {
    const p = places.get(e.id), f = e.frame, room = roomOf(floor, x, e, p);
    if (!room) warnings.push(`${e.id}: no room on ${floor.id} (give "room"), footprints not checked`);
    for (const [i, it] of e.items.entries()) {
      const [wx, wz] = toFrame(f, it.x, it.z), b = models.get(it.model);
      if (room && b && !it.loose && footprint(it, f, b).some((c) => c.some((q) => !inside(q, room.poly))))
        warnings.push(`${e.id} item ${i} ${it.model} at (${it.x}, ${it.z}): leaves room ${room.s.label ?? room.s.id} (fix, or mark loose)`);
      const top = b && (it.y ?? 0) + (it.h ?? 1) * b.max[1];
      if (top !== undefined && top < MIN_TOP) warnings.push(`${e.id} item ${i} ${it.model}: top ${r2(top)} m is hidden under the plan overlay (raise to >= ${MIN_TOP})`);
      const o: ItemProp = { kind: "item", model: it.model, x: r2(wx), z: r2(wz), rot: Math.round(rad(f.rot + (it.rot ?? 0)) * 1000) / 1000 };
      for (const k of ["y", "w", "h", "d", "c", "n", "step"] as const) if (it[k] !== undefined) Object.assign(o, { [k]: it[k] });
      props.push(o);
    }
    for (const s of e.signs ?? []) {
      const [wx, wz] = toFrame(f, s.x, s.z);
      const o: SignProp = { kind: "sign", text: s.text, place: p?.kind ?? "service", x: r2(wx), z: r2(wz), rot: Math.round(rad(f.rot + (s.rot ?? 0)) * 1000) / 1000, y: s.y, w: s.w };
      props.push(s.c ? { ...o, c: s.c } : o);
    }
  }
  return { props, warnings };
}
