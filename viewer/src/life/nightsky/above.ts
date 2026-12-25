// What a walker who looks up at night looks at: the moon, a planet or a known figure of stars. stars.ts says what sky is drawn.
import type { Matrix4, Vector3 } from "three";
import { equatorial, type Moon, type Planet } from "./places.ts";

/** data/stars.json: scripts/fetch_stars.py. */
export type Figure = [name: string, ra: number, dec: number, radius: number];
export interface Sky { turn: Matrix4; moon: Moon; planets: Planet[]; figures: Figure[] }

let shown: Sky | null = null;
/** The night sky drawn now: null by day and at dusk, under cloud, or where none is drawn. */
export const sky = () => shown;
export const setSky = (s: Sky | null) => void (shown = s);

const LOW = Math.sin(8 * Math.PI / 180); // lower, campus is what one looks at
const NEAR = Math.cos(5 * Math.PI / 180); // of the middle of the view, for the moon and planets

/** What lies toward `look` (a unit vector in the scene) and is not `hidden`; the moon first, then planets, then the figure `look` is deepest in, if sky is what it meets. */
export function lookingUpAt({ turn, moon, planets, figures }: Sky, look: Vector3, hidden: (to: Vector3) => boolean): string | null {
  const seen = (at: Vector3) => at.y > LOW && !hidden(at);
  if (moon.lit > 0.02 && moon.at.dot(look) > NEAR && seen(moon.at)) return "Moon";
  const planet = planets.map(({ name, at }) => ({ name, at: at.clone().applyMatrix4(turn) })).filter((p) => p.at.dot(look) > NEAR)
    .sort((a, b) => b.at.dot(look) - a.at.dot(look)).find((p) => seen(p.at));
  if (planet) return planet.name;
  // a degree more than its outermost star, to look straight at that one
  const [figure] = figures.map(([name, ra, dec, radius]) => ({ name, off: equatorial(ra, dec).applyMatrix4(turn).angleTo(look) / ((radius + 1) * Math.PI / 180) }))
    .filter((f) => f.off < 1).sort((a, b) => a.off - b.off);
  return figure && seen(look) ? figure.name : null;
}
