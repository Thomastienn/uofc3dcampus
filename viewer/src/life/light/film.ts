// Ultra's film look (Blender's AgX, High Contrast, +0.2 EV: city/web/build/w5_lut.py) as a formula, for the levels that do not load the
// city's 64^3 table. Fitted to that table: 1% off on average, 2% for 95% of common colours. In: linear scene light. Out: linear sRGB.
const EXPOSURE = 1.1487;
/** Rows; each sums to 1, so grey stays grey. */
const IN = [[0.527, 0.3446, 0.1284], [0.1457, 0.7147, 0.1396], [0.123, 0.2299, 0.6471]];
const OUT = [[2.0371, -0.8014, -0.2357], [-0.3267, 1.3957, -0.069], [-0.265, -0.3598, 1.6248]];
/** (x^A / (x^A + B))^C on each channel between the two. */
const A = 1.2016, B = 0.2543, C = 1.6074;

const mul = (m: number[][], c: number[]) => m.map((r) => r[0] * c[0] + r[1] * c[1] + r[2] * c[2]);
const mat3 = (m: number[][]) => `mat3(${[0, 1, 2].flatMap((c) => m.map((r) => r[c].toFixed(4))).join(", ")})`; // GLSL goes by column

export const film = {
  of: (c: number[]) => mul(OUT, mul(IN, c.map((v) => v * EXPOSURE)).map((v) => { const t = Math.max(v, 1e-6) ** A; return (t / (t + B)) ** C; })).map((v) => Math.min(1, Math.max(0, v))),
  glsl: `vec3 cfFilm(vec3 c) {
  c = pow(max(${mat3(IN)} * c * ${EXPOSURE}, 1e-6), vec3(${A}));
  return clamp(${mat3(OUT)} * pow(c / (c + ${B}), vec3(${C})), 0.0, 1.0);
}`,
};
