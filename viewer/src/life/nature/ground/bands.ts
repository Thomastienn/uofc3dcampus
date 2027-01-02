// The squares and wide walks of the middle of campus are laid in bands of pale and dark slabs (City aerial of Sep 2026): columns 8 m wide, each with
// the same run of uneven bands, begun at another place. They are drawn by the ground's own shader, so they end where the paving does and add nothing
// to the download. Where they are, how they turn and how wide they come is traced; where each column begins is made up.

type Box = readonly [a0: number, a1: number, b0: number, b1: number];
/** A plain walk or round pad in the bands, as a stroke: where it runs and half its width. */
type Plain = readonly [a: number, b: number, a2: number, b2: number, r: number];
/** turn: from east to north, degrees; seam: where one column begins. In m along the bands (a) and across them (b). */
interface Court { turn: number; seam: number; on: readonly Box[]; off: readonly Plain[] }

export const COURTS: readonly Court[] = [
  // Engineering's court and Swann Mall down to the MacEwan Hall loop
  { turn: 0, seam: -130.5, on: [[-165, -122, -233, -213], [-152, -119, -213, -190], [-147, -118, -190, -165], [-144.5, -119, -165, -138], [-139, -118, -138, -121], [-138, -104, -121, -84]],
    off: [[-139.5, -220, -134.5, -219, 6.5], [-136, -184, -130, -182, 7], [-131, -166, -130, -161, 3.5], [-121, -190, -117, -176, 2], [-105, -160, -127, -148, 3], [-127, -148, -143, -131, 3]] },
  // between ICT, Mathematical Sciences and Science B
  { turn: 0, seam: -12, on: [[-105, -53, -324, -311.5], [-84, -53, -371, -324], [-80.5, -76, -313, -289], [-27, -22, -345, -320], [-52, -38, -319, -295], [-46, 29, -318, -279], [29, 60, -318, -308]], off: [] },
  // Kinesiology and the front of Mac Hall
  { turn: 30, seam: -3, on: [[-182, -159, -42, -6], [-110, -94, -45, -22], [-130, -104, 43, 84]], off: [[-103.5, -33, -103.5, -33, 3.5]] },
  // round the library and the Hunter Student Commons
  { turn: 30, seam: -3, on: [[-68, -53, -15, 52], [-86, -35, 24, 52], [-53, -9, -36, -10], [-12, 23, -50, 2], [2, 19, 2, 55], [-10, 20, 55, 108], [-62, 20, 108, 131]],
    off: [[-95, 28, -66, -3, 2.1], [-79, -18, -62, 25, 1.9], [-85, 23, -66, 33, 2]] },
  // east of them
  { turn: 30, seam: -3, on: [[19, 167, 1, 11], [120, 140, 10, 15], [88, 105, -60, -18], [99, 113, -18, 48], [50, 153, 46, 58], [92, 99.5, 57, 150], [68, 89, 127, 142], [20, 62, 107, 113]],
    off: [[93.5, -58, 115, -19, 2], [91, -58, 66, -18, 2], [118, 35, 127, 11, 2], [127, 11, 135, -10, 2], [133, -7, 141, 3, 2], [141, 3, 146, 20, 2], [120, 20, 113, 42, 2.5]] },
  // down to the residences
  { turn: 30, seam: -3, on: [[155, 175, 228, 292], [175, 198, 248, 273], [172, 198, 206, 213.5], [166, 232, 290, 332]], off: [[199, 270, 199, 309, 2.2], [213, 262, 213, 309, 2.2], [197, 318, 185, 332, 2.5]] },
];

/** A run of bands as measured south of the library, m: dark, pale, dark, ... */
export const RUN = [1.5, 1, 1.8, 1.6, 0.9, 1.2, 1.8, 1.2, 0.2, 0.6, 1.2, 1.5, 0.6, 1, 0.9, 1, 0.9, 0.9, 0.9, 0.9, 1, 1];
const COLUMN = 8, LONG = RUN.reduce((s, w) => s + w, 0);
const DARK = RUN.flatMap((w, i) => (i % 2 ? [] : [[RUN.slice(0, i).reduce((s, v) => s + v, 0), w]]));
const ALL = DARK.reduce((s, [, w]) => s + w, 0);

const num = (v: number) => v.toFixed(4);
const nums = (v: readonly number[]) => v.map(num).join(", ");
const around = (c: Court) => [0, 1, 2, 3].map((i) => (i % 2 ? Math.max : Math.min)(...c.on.map((b) => b[i])));
const turned = (t: number) => [Math.cos(t * Math.PI / 180), Math.sin(t * Math.PI / 180)];
const court = (c: Court) => `q = ${c.turn ? `mat2(${nums([turned(c.turn)[0], turned(c.turn)[1], -turned(c.turn)[1], turned(c.turn)[0]])}) * p` : "p"};
  if (lifeInBox(q, vec4(${nums(around(c))}))) {
    if ((${c.on.map((b) => `lifeInBox(q, vec4(${nums(b)}))`).join(" || ")})${c.off.map((o) => ` && lifeOffWalk(q, vec4(${nums(o.slice(0, 4))}), ${num(o[4])})`).join("")})
      return lifeBanded(q, ${num(c.seam)}, ${c.turn ? `abs(dot(dx, vec2(${nums([turned(c.turn)[1], turned(c.turn)[0]])}))) + abs(dot(dy, vec2(${nums([turned(c.turn)[1], turned(c.turn)[0]])})))` : "abs(dx.y) + abs(dy.y)"});
  }`;

/** lifeBands: what the bands multiply the paving's tone by at world xz p; dx, dy: p's step to the next pixel. */
export const BANDS_GLSL = `
bool lifeInBox(vec2 q, vec4 b) { return q.x > b.x && q.x < b.y && q.y > b.z && q.y < b.w; }
bool lifeOffWalk(vec2 q, vec4 s, float r) {
  vec2 d = s.zw - s.xy, e = q - s.xy;
  return length(e - d * clamp(dot(e, d) / max(dot(d, d), 0.0001), 0.0, 1.0)) > r;
}
// m of dark slab from the start of the run to v
float lifeDarkTo(float v) {
  float turns = floor(v / ${num(LONG)}), at = v - turns * ${num(LONG)};
  return turns * ${num(ALL)} + ${DARK.map(([from, w]) => `clamp(at - ${num(from)}, 0.0, ${num(w)})`).join(" + ")};
}
// as much of a pixel px m deep as is dark, so far bands pale into one tone instead of breaking up
float lifeBanded(vec2 q, float seam, float px) {
  float v = q.y + ${num(LONG)} * lifeTileHash(vec2(floor((q.x - seam) / ${num(COLUMN)}), seam));
  px = max(px, 0.02);
  return mix(1.1, 0.7, (lifeDarkTo(v + 0.5 * px) - lifeDarkTo(v - 0.5 * px)) / px);
}
float lifeBands(vec2 p, vec2 dx, vec2 dy) {
  vec2 q;
  ${COURTS.map(court).join("\n  ")}
  return 1.0;
}`;
