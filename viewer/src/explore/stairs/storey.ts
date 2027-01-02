// The stairs of the floor walked, as its walker meets them: what is stood on, what leads along, and where the next floor takes over.
import type { Point } from "../../../../schema/floorplan";
import type { Terrain } from "../motion";
import { floorGround, STEP, type Ground } from "./ground.ts";
import { lead } from "./guide.ts";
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

const ROOM = 1.35, FAR = 3, ASIDE = 0.3; // m to walk on past the last tread: enough, and as good as any; and free to either side
const AROUND = [0, 1, -1, 2, -2, 3, -3, 4, -4, 5, -5, 6, -6].map((k) => k * Math.PI / 8);
/** A stair whose end on this floor faces the next flight or a hole, with its walking line turned to the free floor there. */
function aside(w: Well, foot: boolean, floor: Ground): Well & { aside?: boolean } {
  const n = w.line.length, [end, edge] = foot ? [0, 1] : [n - 1, n - 2], [x, y, z] = w.line[end], [ex, , ez] = w.line[edge];
  const l = Math.hypot(x - ex, z - ez), ahead = Math.atan2(x - ex, z - ez);
  /** Metres to walk that way, to a spot on the floor itself: the lowest treads of the next flight can be stepped over. */
  function room(t: number) {
    const s = Math.sin(ahead + t), c = Math.cos(ahead + t);
    let free = 0, wide = 0;
    for (let r = 0.15, h: number | null = 0; r <= FAR; r += 0.15) {
      const [left, on, right]: (number | null)[] = [-ASIDE, 0, ASIDE].map((a) => floor(ex + r * s + a * c, ez + r * c - a * s, h!));
      if (on == null) break;
      h = on;
      wide += r > 0.5 && (left == null || right == null) ? 0.05 : 0.15; // a tight way counts less
      if (h === 0) free = wide;
    }
    return free;
  }
  if (room(0) > ROOM) return w;
  const turn = AROUND.map((t) => ({ t, good: room(t) - Math.abs(t) / 2 })).reduce((a, b) => (b.good > a.good ? b : a)).t;
  if (!turn) return w;
  const to: Well["line"][number] = [ex + l * Math.sin(ahead + turn), y, ez + l * Math.cos(ahead + turn)];
  return { ...w, aside: true, line: w.line.map((p, i) => (i === end ? to : p)) };
}

/** `all`: the building's stairs (wellsOf). `more`: anything else to walk on, such as a ramp in a passage to the next building, or the steps in `open`:
 * convex outlines where the floor has no slab, besides the stairs' own. */
export function storey(all: Well[], floor: string, more?: Ground, open: Point[][] = []): Storey {
  const up = all.filter((w) => w.from === floor), down = all.filter((w) => w.to === floor);
  const base = (w: Well) => (w.to === floor ? -w.rise : 0), own = floorGround(up, down, [...holesIn(all, floor), ...open]);
  const ground = (x: number, z: number, y: number, down?: boolean) => {
    const h = own(x, z, y, down), g = more?.(x, z, y);
    return g != null && (h == null || g > h) ? g : h;
  };
  const stairs = [...up.map((w) => aside(w, true, ground)), ...down.map((w) => aside(w, false, ground))];
  return {
    up, down,
    floor: (x, z) => own(x, z, 0) === 0 || more?.(x, z, 0) != null,
    ground,
    lead: (p, ux, uz, last) => lead(stairs, base, p, p.y, ux, uz, last),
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
