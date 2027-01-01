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

const r2 = (v: number) => Math.round(v * 100) / 100;
/** The guessed things that keep clear of what a photo shows of the same kind, after those. */
export const seenFirst = (seen: Spot[], guessed: Spot[]) =>
  [...seen, ...guessed.filter((g) => !seen.some((s) => s.kind === g.kind && Math.hypot(s.at[0] - g.at[0], s.at[1] - g.at[1]) < APART))];
const APART = 4; // m

/** Spots as scenery.bin has them, in order of place, which packs smaller. surface: m over the land of the map's fill; roof: of the building's top there. */
export function baked(spots: Spot[], surface: (x: number, z: number) => number, roof: (x: number, z: number) => number | undefined): Details {
  const out: Details = { details: {}, detailY: {} };
  for (const { kind, at: [x, z], dir, up = 0 } of [...spots].sort((a, b) => a.kind.localeCompare(b.kind) || a.at[0] - b.at[0])) {
    const t = (dir * Math.PI) / 180, base = kind.startsWith("roof_") ? roof(x, z) : surface(x + 0.3 * Math.sin(t), z - 0.3 * Math.cos(t));
    if (base === undefined) { console.warn("no roof under", kind, x, z); continue; }
    (out.details[kind] ??= []).push(r2(x), r2(z), r2(Math.PI - t));
    (out.detailY[kind] ??= []).push(r2(base + up));
  }
  return out;
}
