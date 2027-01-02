// What of the details shows: by graphics level and season. And their form in scenery.bin, as the props have theirs. Pure.
import type { Level } from "../../../quality";
import { DETAILS, type Detail, type DetailKind, type Spot } from "./kinds.ts";

/** Per kind: flat x, z, turn (three.js rotation.y), and the m over the bare land of each. */
export interface Details { details: Record<string, number[]>; detailY: Record<string, number[]> }

const LEVELS: Level[] = ["verylow", "low", "medium", "high"];
/** The kinds a level draws: none at Very low, all those of the level below at each. */
export const kindsAt = (l: Level) => (Object.keys(DETAILS) as DetailKind[]).filter((k) => LEVELS.indexOf(DETAILS[k].from) <= LEVELS.indexOf(l));
/** Whether a kind is out on that day: the summer's from May to September. */
export const isOut = (k: DetailKind, d: Date) => !(DETAILS[k] as Detail).summer || (d.getMonth() >= 4 && d.getMonth() <= 8);
/** The share of the bikes left in the racks: a third from November to March. */
export const bikeShare = (d: Date) => (d.getMonth() >= 10 || d.getMonth() <= 2 ? 0.35 : 1);

/** m from the camera out to which a detail draws at a tier: they are smaller than the props. */
export const TIER_UNTIL: Record<Level, number> = { high: 45, medium: 120, low: Infinity, verylow: Infinity };
/** The steps of a level's ladder a kind is ever near or far enough for. */
export const stepsOf = (k: DetailKind, steps: Level[]) => steps.filter((_, i) => !i || TIER_UNTIL[steps[i - 1]] < DETAILS[k].until);
/** The models come packed by the level that first draws them and by tier, as one file each would be 150 requests and a third headers
 *  (bake/models.ts). `at`: each kind's .glb, its first byte after the header and its length. */
export interface Pack { at: Record<string, [number, number]> }
export const packUrl = (from: Detail["from"], tier: Level) => `/models/_details/${from}_${tier}.bin`;

const r2 = (v: number) => Math.round(v * 100) / 100;
/** The guessed things that keep clear of what a photo shows of the same kind, after those. */
export const seenFirst = (seen: Spot[], guessed: Spot[]) =>
  [...seen, ...guessed.filter((g) => !seen.some((s) => family(s.kind) === family(g.kind) && Math.hypot(s.at[0] - g.at[0], s.at[1] - g.at[1]) < APART))];
const APART = 4; // m
const family = (k: DetailKind) => k.replace(/^bike_.*/, "bike");

/** Spots as scenery.bin has them, in order of place, which packs smaller. surface: m over the land of the map's fill; roof: of the building's top there, where the roof kinds stand whatever their `up`; with no roof there, one with an `up` stands in an open yard. */
export function baked(spots: Spot[], surface: (x: number, z: number) => number, roof: (x: number, z: number) => number | undefined): Details {
  const out: Details = { details: {}, detailY: {} };
  for (const { kind, at: [x, z], dir, up = 0 } of [...spots].sort((a, b) => a.kind.localeCompare(b.kind) || a.at[0] - b.at[0])) {
    const t = (dir * Math.PI) / 180, over = kind.startsWith("roof_") ? roof(x, z) : undefined, ground = !kind.startsWith("roof_") || (over === undefined && up > 0);
    const base = ground ? surface(x + 0.3 * Math.sin(t), z - 0.3 * Math.cos(t)) : over;
    if (base === undefined) { console.warn("no roof under", kind, x, z); continue; }
    (out.details[kind] ??= []).push(r2(x), r2(z), r2(Math.PI - t));
    (out.detailY[kind] ??= []).push(r2(ground ? base + up : base));
  }
  return out;
}
