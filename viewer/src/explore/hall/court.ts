// The floor of the hall: terrazzo court, the six wide seating steps down to the basement, the walking stair 135Y beside them,
// the basement floor and the glass rails (hall_plans.png, hall_section_EW.png, ad_Schulich-Atrium1_.jpg).
import type { Parts } from "./parts";
import { BASE, BASEMENT, COURT, COURT_WEST, FACE, FLIGHT, LANDING, NORTH, RISERS, SLAB, SOLID, SOUTH, STAIR_Z, TOP, TREAD, faceX, stepTop } from "./plan";

const TERRAZZO = 0xf3f2ee, CONCRETE = 0xc6c7c3, STAIR = 0xe3e1db, METAL = 0x8d9499;

/** A glass rail along z, sloping from y0 at x0 to y1 at x1, one metre high with a steel handrail. */
function rail(s: Parts, g: Parts, x0: number, y0: number, x1: number, y1: number, z: number) {
  const top = 1.05;
  g.face(0xffffff, [x0, y0, z], [x1, y1, z], [x1, y1 + top, z], [x0, y0 + top, z]);
  s.face(METAL, [x0, y0 + top, z - 0.03], [x1, y1 + top, z - 0.03], [x1, y1 + top + 0.05, z + 0.03], [x0, y0 + top + 0.05, z + 0.03]);
}

/** `under`: what stands in for floor B1 while that is not drawn. */
export function court(s: Parts, g: Parts, under: Parts) {
  const [cx0, cz0, cx1, cz1] = COURT;
  // Terrazzo only where the drawing shows it (z -279.9..-272.7); polished concrete elsewhere.
  s.floor(TERRAZZO, COURT_WEST, -279.9, TOP, -272.7, 0);
  s.floor(CONCRETE, cx0, cz0, cx1, -279.9, 0);
  s.floor(CONCRETE, cx0, -272.7, cx1, cz1, 0);

  /** A step or a landing: solid at the low end, further up a slab over the rooms of floor B1. */
  const step = (color: number, x0: number, z0: number, x1: number, top: number, z1: number, thick: number) => {
    const low = x0 > SOLID ? BASEMENT : Math.max(BASEMENT, top - thick);
    s.box(color, x0, low, z0, x1, top, z1);
    if (low > BASEMENT) under.box(color, x0, BASEMENT, z0, x1, low, z1);
  };
  // Seating steps: white terrazzo, 0.57 m rises, between the stair and corridor 121Z.
  for (let k = 1; k < RISERS; k++)
    step(TERRAZZO, TOP + (k - 1) * TREAD, STAIR_Z[1], TOP + k * TREAD, stepTop(k), SOUTH, 0.77);

  // Stair 135Y: three flights of eight rises, two landings, falling east from the court to the basement.
  const rise = 4 / 3 / 8, flight = FLIGHT, landing = LANDING;
  let x = TOP, y = 0;
  for (let f = 0; f < 3; f++) {
    for (let j = 1; j <= 7; j++)
      step(STAIR, x + (j - 1) * flight / 7, STAIR_Z[0], x + j * flight / 7, y - j * rise, STAIR_Z[1], 0.5);
    const yEnd = y - 8 * rise;
    rail(s, g, x, y, x + flight, yEnd, STAIR_Z[0]);
    rail(s, g, x, y, x + flight, yEnd, STAIR_Z[1]);
    x += flight;
    y = yEnd;
    if (f < 2) {
      step(STAIR, x, STAIR_Z[0], x + landing, y, STAIR_Z[1], 0.5);
      rail(s, g, x, y, x + landing, y, STAIR_Z[0]);
      rail(s, g, x, y, x + landing, y, STAIR_Z[1]);
      x += landing;
    }
  }

  // Basement floor east of the steps, and the pit north of the stair. Edge faces of the court slab.
  under.face(CONCRETE, [BASE, BASEMENT, NORTH], [BASE, BASEMENT, SOUTH], [faceX(SOUTH), BASEMENT, SOUTH], [faceX(NORTH), BASEMENT, NORTH]);
  under.floor(CONCRETE, TOP, NORTH, BASE, STAIR_Z[0], BASEMENT);
  under.wall(0xeeeeea, TOP, SOUTH, TOP, NORTH, BASEMENT, SLAB);
  s.wall(0xeeeeea, TOP, SOUTH, TOP, NORTH, SLAB, 0); // edge of the court slab over the pit, the stair and the steps
  // Retaining wall under corridor 121Z, with its glass rail along the edge.
  const last = FACE.at(-1)!;
  under.wall(0xeeeeea, last[0], SOUTH, TOP, SOUTH, BASEMENT, SLAB);
  s.wall(0xeeeeea, last[0], SOUTH, TOP, SOUTH, SLAB, 0);
  rail(s, g, TOP, 0, last[0], 0, SOUTH);
}
