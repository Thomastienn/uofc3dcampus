// Flat white ceiling ring at the top of the hall and the glass skylight above it: one slope, high side south,
// with an upright glazed band all round (hall_section_NS.png, LiDAR heights from FACTS.md). Frame spacing is a guess.
import type { Parts } from "./parts";
import { ROOF } from "./plan";

const WHITE = 0xf6f6f3, OUTER = [-158.8, -283.2, -111.8, -271.2], OPENING = [-156.2, -281, -114.2, -273];
const Y_NORTH = 19.3, Y_SOUTH = 20.9;
const slope = (z: number) => Y_NORTH + (z - OPENING[1]) / (OPENING[3] - OPENING[1]) * (Y_SOUTH - Y_NORTH);

export function roof(s: Parts, g: Parts) {
  const [x0, z0, x1, z1] = OUTER, [a, b, c, d] = OPENING, top = ROOF + 1;
  s.box(WHITE, x0, ROOF, z0, x1, top, b);
  s.box(WHITE, x0, ROOF, d, x1, top, z1);
  s.box(WHITE, x0, ROOF, b, a, top, d);
  s.box(WHITE, c, ROOF, b, x1, top, d);
  // Upright glazed band, then the sloping glass; white mullions on the band and a frame grid on the slope.
  const wall = (ax: number, az: number, bx: number, bz: number) => {
    g.face(0xffffff, [ax, top, az], [bx, top, bz], [bx, slope(bz), bz], [ax, slope(az), az]);
    const n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 2.4));
    for (let i = 0; i <= n; i++) {
      const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n;
      s.box(WHITE, x - 0.05, top, z - 0.05, x + 0.05, slope(z), z + 0.05);
    }
  };
  wall(a, b, c, b);
  wall(a, d, c, d);
  wall(a, b, a, d);
  wall(c, b, c, d);
  g.face(0xffffff, [a, slope(b), b], [c, slope(b), b], [c, slope(d), d], [a, slope(d), d]);
  for (let x = a; x <= c + 0.01; x += (c - a) / 16) s.face(WHITE, [x - 0.04, slope(b), b], [x + 0.04, slope(b), b], [x + 0.04, slope(d), d], [x - 0.04, slope(d), d]);
  for (let z = b; z <= d + 0.01; z += (d - b) / 4)
    s.face(WHITE, [a, slope(z), z - 0.05], [c, slope(z), z - 0.05], [c, slope(z), z + 0.05], [a, slope(z), z + 0.05]);
}
