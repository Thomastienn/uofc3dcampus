// The stairs of the floor walked, as its walker meets them: what is stood on, and where the next floor takes over.
import type { Point } from "../../../../schema/floorplan";
import type { Terrain } from "../motion";
import { floorGround, STEP, type Ground } from "./ground.ts";
import { height, holesIn, type Well } from "./wells.ts";

/** Climbing past this share of a stair, or down past the rest of it, the other floor is the one walked. Apart, so that standing half way does not switch back and forth. */
const OVER = 0.55;

export type Storey = Terrain & {
  up: Well[]; down: Well[];
  /** Whether (x, z) is floor, or anything else to walk on near its height, but no stair. */
  floor(x: number, z: number): boolean;
  /** The stair whose other floor is walked from here on, and how much higher that floor is, metres. */
  swap(p: { x: number; z: number; y: number }): { well: Well; to: string; by: number } | null;
};

const DOWNCAST = -0.12, SIDE = 2.5; // rad and m from its head: looking down this much there takes the stair down where another goes up from the same spot

/** `all`: the building's stairs (wellsOf). `more`: anything else to walk on, such as a ramp in a passage to the next building, or the steps in `open`:
 * convex outlines where the floor has no slab, besides the stairs' own. */
export function storey(all: Well[], floor: string, more?: Ground, open: Point[][] = []): Storey {
  const up = all.filter((w) => w.from === floor), down = all.filter((w) => w.to === floor);
  const base = (w: Well) => (w.to === floor ? -w.rise : 0), own = floorGround(up, down, [...holesIn(all, floor), ...open]);
  const ground = (x: number, z: number, y: number, down?: boolean) => {
    const h = own(x, z, y, down), g = more?.(x, z, y);
    return g != null && (h == null || g > h) ? g : h;
  };
  return {
    up, down,
    floor: (x, z) => own(x, z, 0) === 0 || more?.(x, z, 0) != null,
    ground,
    dives: (p) => p.y < 0.05 && p.pitch < DOWNCAST && down.some(({ line }) => Math.hypot(line.at(-2)![0] - p.x, line.at(-2)![2] - p.z) < SIDE),
    swap(p) {
      for (const w of p.y > 0 ? up : down) {
        if (p.y > 0 ? p.y < OVER * w.rise : p.y > -OVER * w.rise) continue;
        if (w.slopes.some((s) => Math.abs((height(s, p.x, p.z) ?? Infinity) + base(w) - p.y) < STEP)) return { well: w, to: p.y > 0 ? w.to : w.from, by: p.y > 0 ? w.rise : -w.rise };
      }
      return null;
    },
  };
}

/** The nearest spot of the floor itself that is free, up to 4 m away: a stair can end in or outside the outer wall of the other
 * floor's plan, and a landing picked on the map can lie in the hole over one. The spot asked for when there is none. */
export function footing(on: Storey, clear: (x: number, z: number) => boolean, { x, z }: { x: number; z: number }) {
  for (let r = 0; r <= 4; r += 0.2) for (let k = 0; k < (r ? 16 : 1); k++) {
    const a = x + r * Math.sin(k * Math.PI / 8), b = z + r * Math.cos(k * Math.PI / 8);
    if (on.floor(a, b) && clear(a, b)) return { x: a, z: b };
  }
  return { x, z };
}
