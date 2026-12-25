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

/** What lies toward `look` (a unit vector in the scene) and is not `hidden`; the moon first, then planets, then the figure `look` is deepest in. */
export function lookingUpAt({ turn, moon, planets, figures }: Sky, look: Vector3, hidden: (to: Vector3) => boolean): string | null {
  const seen = (at: Vector3) => at.y > LOW && !hidden(at);
  if (moon.lit > 0.02 && moon.at.dot(look) > NEAR && seen(moon.at)) return "Moon";
  const best = <T>(all: { it: T; at: Vector3; off: number }[]) => all.filter((o) => o.off < 1).sort((a, b) => a.off - b.off).find((o) => seen(o.at))?.it;
  const planet = best(planets.map((it) => {
    const at = it.at.clone().applyMatrix4(turn);
    return { it, at, off: at.angleTo(look) / Math.acos(NEAR) };
  }));
  if (planet) return planet.name;
  const figure = best(figures.map((it) => {
    const at = equatorial(it[1], it[2]).applyMatrix4(turn);
    return { it, at, off: at.angleTo(look) / (it[3] * Math.PI / 180) };
  }));
  return figure?.[0] ?? null;
}
