// The squares and wide walks of the middle of campus are laid in bands of pale and dark slabs: columns some 8 m wide, each with its own run of
// bands, traced row by row from the City aerial of Sep 2026 (data/paving_bands.json, scripts/trace_bands.py; rows a tree hides are guessed).
// They are drawn by the ground's own shader, so they end where the paving does. The rows lie in the noise texture's two spare channels: High
// has no texture unit left.
import traced from "../../../../../data/paving_bands.json" with { type: "json" };

/** In m along the bands (a) and across them (b), turned `turn` degrees from east to north. off: plain walks and pads, strokes [a, b, a2, b2, half their width]. */
interface Court { turn: number; off: number[][]; areas: { box: number[]; seams: number[]; start: number; rows: number; columns: string[] }[] }
export const COURTS: readonly Court[] = traced.courts;
const ROW = traced.row;

/** A column's slab rows, 1 dark, from how many are pale, dark, pale, ... */
export const slabRows = (runs: string) => [...runs].flatMap((n, i) => Array<number>(parseInt(n, 36)).fill(i % 2));

/** Two bytes a texel: how many rows of its column before this one are dark (mod 256), and if this one is. A column ends with one texel more, for its end. */
export function bandTexels(): Uint8Array {
  const out: number[] = [];
  for (const c of COURTS) for (const a of c.areas) for (const runs of a.columns) {
    let dark = 0;
    for (const v of [...slabRows(runs), 0]) out.push(dark % 256, v * 255), (dark += v);
  }
  return Uint8Array.from(out);
}

const num = (v: number) => v.toFixed(4);
const nums = (v: readonly number[]) => v.map(num).join(", ");
const around = (c: Court) => [0, 1, 2, 3].map((i) => (i % 2 ? Math.max : Math.min)(...c.areas.map((a) => a.box[i])));
const turned = (t: number) => [Math.cos(t * Math.PI / 180), Math.sin(t * Math.PI / 180)];
let texel = 0; // where the next area's rows begin
const area = (a: Court["areas"][number]) => {
  const from = texel, each = a.rows + 1;
  texel += each * a.columns.length;
  return `if (lifeInBox(q, vec4(${nums(a.box)}))) at = vec3(${[num(from), ...a.seams.map((s) => `step(${num(s)}, q.x) * ${num(each)}`)].join(" + ")}, q.y - ${num(a.start)}, ${num(a.rows)});`;
};
const court = (c: Court) => {
  const [cos, sin] = turned(c.turn);
  return `q = ${c.turn ? `mat2(${nums([cos, sin, -sin, cos])}) * p` : "p"};
  if (at.x < 0.0 && lifeInBox(q, vec4(${nums(around(c))}))${c.off.map((o) => ` && lifeOffWalk(q, vec4(${nums(o.slice(0, 4))}), ${num(o[4])})`).join("")}) {
    ${c.areas.map(area).join("\n    else ")}
    across = vec2(${nums([sin, cos])});
  }`;
};

/** lifeBands: what the bands multiply the paving's tone by at world xz p; dx, dy: p's step to the next pixel. It looks for the area first and draws
 *  the bands once, for all: with a copy in each area an Intel GPU took 3.5 ms more a frame. */
export const BANDS_GLSL = `
bool lifeInBox(vec2 q, vec4 b) { return q.x > b.x && q.x < b.y && q.y > b.z && q.y < b.w; }
bool lifeOffWalk(vec2 q, vec4 s, float r) {
  vec2 d = s.zw - s.xy, e = q - s.xy;
  e -= d * clamp(dot(e, d) / max(dot(d, d), 0.0001), 0.0, 1.0);
  return dot(e, e) > r * r;
}
// dark rows of the column at texel from, up to row v
float lifeDarkTo(float from, float v) {
  float at = from + floor(v);
  vec2 t = texelFetch(lifeNoise, ivec2(int(mod(at, 256.0)), int(at / 256.0)), 0).ba;
  return t.x * 255.0 + t.y * fract(v);
}
// as much of a pixel px rows deep as is dark, so far bands pale into one tone instead of breaking up
float lifeBanded(float from, float v, float rows, float px) {
  px = clamp(px, 0.05, 200.0);
  float a = clamp(v - 0.5 * px, 0.0, rows), b = clamp(v + 0.5 * px, 0.0, rows);
  float dark = mod(lifeDarkTo(from, b) - lifeDarkTo(from, a) + 256.5, 256.0) - 0.5; // the count starts over at 256
  return mix(1.1, 0.7, clamp(dark / px, 0.0, 1.0));
}
float lifeBands(vec2 p, vec2 dx, vec2 dy) {
  vec2 q, across;
  vec3 at = vec3(-1.0); // the texel its column begins at, m from its first row, its rows
  ${COURTS.map(court).join("\n  ")}
  return at.x < 0.0 ? 1.0 : lifeBanded(at.x, at.y / ${num(ROW)}, at.z, (abs(dot(dx, across)) + abs(dot(dy, across))) / ${num(ROW)});
}`;
