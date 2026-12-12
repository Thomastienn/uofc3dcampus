import type { RoomKit } from "./kit";

const metal = 0x433d39, stone = 0xceb99e;
const colors = [0xd55239, 0x5ca490, 0xf7c653, 0xc23a30, 0x408591];

/** Laminated tables with the round seats on cantilevered arms seen in the food court photos. */
export function seating({ box, cylinder, block }: RoomKit) {
  let table = 0;
  function bay(x: number, z: number) {
    block(x, z, 2.14, 1.76);
    box(metal, x, 0.736, z, 2.14, 0.053, 0.86);
    box(stone, x, 0.768, z, 2.13, 0.012, 0.85);
    box(metal, x, 0.35, z, 1.56, 0.08, 0.06);
    for (const a of [-0.73, 0, 0.73]) {
      cylinder(metal, x + a, 0.354, z, 0.042, 0.7, 8);
      box(metal, x + a, 0.323, z, 0.062, 0.054, 1.4);
      for (const b of [-0.69, 0.69]) {
        cylinder(metal, x + a, 0.215, z + b, 0.036, 0.43, 8);
        cylinder(0x302c2c, x + a, 0.43, z + b, 0.196, 0.045);
        cylinder(0x525358, x + a, 0.46, z + b, 0.19, 0.028);
      }
    }
    // A few notebooks, laptops, and takeaway cups among the empty seats.
    if (table % 3 === 0) {
      box(0x324759, x - 0.35, 0.798, z - 0.08, 0.23, 0.045, 0.3, 0.17);
      box(0xf1e0c1, x - 0.35, 0.794, z - 0.08, 0.232, 0.023, 0.301, 0.17);
      box(colors[table % 5], x - 0.32, 0.838, z - 0.07, 0.23, 0.035, 0.3, -0.16);
    }
    if (table % 4 === 1) {
      box(0x939894, x, 0.787, z + 0.14, 0.34, 0.025, 0.25);
      box(0x29252e, x, 0.909, z + 0.02, 0.34, 0.235, 0.018);
      box(0x699dbb, x, 0.909, z + 0.03, 0.312, 0.201, 0.003);
      box(0xd2eaf1, x - 0.05, 0.909, z + 0.032, 0.15, 0.14, 0.003);
      box(0x545758, x, 0.8, z + 0.1, 0.288, 0.004, 0.1);
    }
    if (table++ % 3) {
      cylinder(0xf9efe2, x + 0.42, 0.845, z + 0.15, 0.046, 0.14, 10);
      cylinder(0xc18c5a, x + 0.42, 0.849, z + 0.15, 0.047, 0.071, 10);
      cylinder(0x4d3930, x + 0.42, 0.921, z + 0.15, 0.05, 0.019, 10);
    }
  }
  for (const side of [-1, 1]) {
    for (const z of [-3.1, 0.1, 4.3, 7.7, 11.2]) bay(side * 4.4, z);
    for (const z of [-3.1, 4.3, 7.7]) bay(side * 8.2, z);
  }
  for (const x of [-3.9, 0, 3.9]) bay(x, -10.8);
}

/** Generic, unbranded service counters. The wood surround, steel reveal, display case and cup dispensers
 *  are taken from the Starcraft Construction gallery. Names and product colours are illustrative. */
export function counters({ box, block, text, cylinder }: RoomKit) {
  function kiosk(x: number, z: number, yaw: number, name: string, accent: number) {
    const c = Math.cos(yaw), s = Math.sin(yaw);
    const X = (u: number, v: number) => x + c * u + s * v;
    const Z = (u: number, v: number) => z + c * v - s * u;
    const slab = (color: number, u: number, y: number, v: number, w: number, h: number, d: number) =>
      box(color, X(u, v), y, Z(u, v), w, h, d, yaw);
    const tube = (color: number, u: number, y: number, v: number, r: number, h: number) =>
      cylinder(color, X(u, v), y, Z(u, v), r, h, 8);
    block(X(0, -0.98), Z(0, -0.98), 5.7, 2.12, yaw);
    slab(0x413330, 0, 1.65, -1.88, 5.6, 3.3, 0.14);
    slab(0xa69687, 0, 1.15, -1.72, 5, 1.52, 0.08);
    slab(accent, 0, 3, -0.65, 5.67, 0.72, 0.77);
    slab(0xfcd9ad, 0, 2.64, -0.61, 5.2, 0.041, 0.65);
    text(name, 0xffefc6, X(0, -0.245), 3.01, Z(0, -0.245), 2.75, 0.49, yaw);
    for (const sign of [-1, 1]) {
      slab(0x895638, sign * 2.71, 1.35, -0.82, 0.23, 2.7, 1.09);
      slab(0xe8ba81, sign * 2.59, 1.35, -0.27, 0.05, 2.69, 0.035);
    }
    // Heat lamps and graphic menu boards, with short rules in place of invented prices.
    for (let k = -2; k <= 2; k++) {
      const u = k * 0.94;
      slab(0x1c2d34, u, 2.13, -1.54, 0.92, 0.59, 0.06);
      slab(colors[k + 2], u - 0.22, 2.13, -1.502, 0.38, 0.46, 0.01);
      for (let j = 0; j < 5; j++) slab(0xe2e5d6, u + 0.19, 2.28 - j * 0.076, -1.5, j % 2 ? 0.27 : 0.36, 0.023, 0.01);
      tube(0xfffcdf, u, 2.59, -0.42, 0.097, 0.063);
    }
    slab(0x50372b, 0, 0.49, -0.4, 5.3, 0.98, 0.78);
    for (let i = 0; i < 19; i++) slab(i % 3 === 0 ? 0xab6a3b : 0x9e6136, -2.43 + 0.27 * i, 0.54, 0, 0.263, 0.82, 0.035);
    slab(0xabaead, 0, 0.08, 0, 5.2, 0.14, 0.04);
    slab(0x272934, 0, 1, -0.35, 5.35, 0.092, 0.9);
    // Display case, bottles and silver trim.
    slab(0x476169, -1.41, 1.35, -0.55, 1.8, 0.66, 0.14);
    for (const i of [-2.29, -0.53]) slab(0xc1c4ba, i, 1.37, -0.245, 0.04, 0.67, 0.53);
    for (let i = 0; i < 3; i++) {
      const y = 1.08 + i * 0.31;
      slab(0xd9e3d8, -1.41, y, -0.223, 1.8, 0.045, 0.55);
      if (i < 2) for (let k = 0; k < 11; k++) {
        const u = -2.17 + k * 0.15;
        tube(colors[(i + Math.floor(k / 3)) % 5], u, y + 0.116, -0.13, 0.055, 0.18);
        tube(0xe9e2c9, u, y + 0.222, -0.13, 0.033, 0.05);
      }
    }
    slab(0x888f95, 0.24, 1.32, -0.54, 0.61, 0.55, 0.36);
    slab(0x343943, 0.24, 1.26, -0.34, 0.49, 0.34, 0.06);
    for (const u of [0.83, 1.02, 1.21]) tube(0xf9eccf, u, 1.2, -0.34, 0.064, 0.31);
    slab(0x303236, 1.85, 1.2, -0.3, 0.34, 0.33, 0.18);
    slab(0x8cb9b4, 1.85, 1.23, -0.196, 0.28, 0.14, 0.02);
  }
  for (const side of [-1, 1]) {
    const yaw = -side * Math.PI / 2;
    kiosk(11 * side, -2.75, yaw, side < 0 ? "NOODLES" : "BAKERY", side < 0 ? 0xad452e : 0x704337);
    kiosk(11 * side, 3.02, yaw, side < 0 ? "MARKET" : "FRESH", side < 0 ? 0x2a6560 : 0x4b704a);
    kiosk(11 * side, 8.79, yaw, side < 0 ? "COFFEE" : "DELI", side < 0 ? 0x804735 : 0x965034);
  }
}
