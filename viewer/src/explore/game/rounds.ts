// The rules of "Where am I?": the five spots a seed gives, what a guess is worth, and the link that shares the seed. Pure, tested in game.test.ts.
import { rand } from "../../life/noise.ts";
import type { Point, Start } from "../motion";
import { halls, type Hall } from "../places.ts";

/** Where a round starts: a spot of data/drop_spots.json, or one of the halls drawn in detail. */
export type Drop = Start & { hall?: Hall };
export const ROUNDS = 5, FULL = 1000;
const APART = 120; // m between the spots of one game
const PARAM = "whereami";

/** A text as a 32-bit integer (FNV-1a). */
const hash = (s: string) => [...s].reduce((h, c) => Math.imul(h ^ c.codePointAt(0)!, 0x01000193), 0x811c9dc5);

/** The same seed always gives the same spots: four outdoors, the first always, and one hall. */
export function drops(seed: string, outdoors: number[][]): Drop[] {
  const next = rand(hash(seed)), any = <T>(of: T[]) => of[Math.floor(next() * of.length)];
  const code = any(Object.keys(halls) as Hall[]), { point, bearing } = halls[code], hall = { ...point, bearing, hall: code };
  const out: Drop[] = [];
  while (out.length < ROUNDS - 1) {
    const [x, z, bearing] = any(outdoors);
    if ([hall, ...out].every((o) => metres(o, { x, z }) >= APART)) out.push({ x, z, bearing });
  }
  out.splice(1 + Math.floor(next() * (ROUNDS - 1)), 0, hall);
  return out;
}

export const metres = (a: Point, b: Point) => Math.round(Math.hypot(a.x - b.x, a.z - b.z));
/** A round is worth 1,000 points, less 2 for every metre the guess is off. */
export const points = (m: number) => Math.max(0, FULL - 2 * m);

export const newSeed = () => Math.random().toString(36).slice(2, 8);
export const gameQuery = (seed: string) => `?${new URLSearchParams({ [PARAM]: seed })}`;
/** The seed of a shared link, "" for one that only opens a game, null for any other link. */
export const readSeed = (search: string) => new URLSearchParams(search).get(PARAM)?.trim().slice(0, 40) ?? null;
