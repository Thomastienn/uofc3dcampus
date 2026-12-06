// Fallen leaves on the ground through the fall, on every level but very low: a thin scatter over all of it (lawns, paths, plazas;
// roads lighter, water none) and the up-facing tops of the street furniture, thickening where broadleaf crowns stand near
// (leafmap.ts: spread downwind over 3-30 m) in clumps and wind streaks, drawn leaf by leaf up close. Over the lawns (grass.ts)
// and the snow (it thins out as the snow comes: only the season's last flurries lie on it).
import type * as THREE from "three";
import { MAP_KINDS } from "../../map/ground/osmGround";
import { LEVELS } from "../../quality";
import type { Stage } from "../../stage";
import { bare, winter } from "../clock";
import { fragDecl, world } from "../glsl";
import { lookDate, onClock, onDressed, onSurface, patch } from "../hooks";
import { autumn, GROUND_GLSL, toLinear } from "./kinds";
import { leafBoxU, leafMapU } from "./leaves";

/** How much of the season's leaves lie 0..1. */
const litterU = { value: 0 };

/** Scattered leaves, drawn per pixel. lifeLeaves(p, cover): at world p (m), leaves over a share cover of the ground, in five
 *  layers; rgb their colour, a how much of the pixel they cover. Past a few pixels a leaf each layer shows its average, so far
 *  lawns never flicker. */
const LEAVES_GLSL = `
vec4 lifeHash4(vec2 p) {
  vec4 q = fract(p.xyxy * vec4(0.1031, 0.103, 0.0973, 0.1099));
  q += dot(q, q.wzxy + 33.33);
  return fract((q.xxyz + q.yzzw) * q.zywx);
}
vec4 lifeLeafLayer(vec2 p, float s, float cover, float px) {
  vec2 id = floor(p / s), f = fract(p / s) - 0.5;
  vec4 h = lifeHash4(id + s * 97.0);
  float a = 6.2832 * h.y, c = cos(a), sn = sin(a);
  vec2 q = mat2(c, sn, -sn, c) * (f - (h.zw - 0.5) * 0.08);
  // a leaf pointed at both ends, narrow (ash) to round (aspen), its tip inside the cell however it turns
  float L = 0.45, t = q.x / L;
  float e = max(abs(q.y) - mix(0.17, 0.3, h.w) * (1.0 - t * t), abs(q.x) - L); // under 0 inside
  float aa = px / s, leaf = 1.0 - smoothstep(-aa, aa, e);
  // linear: aspen and ash gold to amber, a few rusty maple reds, the oldest brown
  vec3 col = h.z < 0.4 ? mix(vec3(0.78, 0.5, 0.05), vec3(0.7, 0.36, 0.03), h.w)
    : h.z < 0.7 ? vec3(0.62, 0.27, 0.03) : h.z < 0.82 ? vec3(0.5, 0.09, 0.02) : vec3(0.3, 0.15, 0.05);
  col *= (0.8 + 0.4 * fract(h.x * 7.13)) * (1.0 - 0.35 * (1.0 - smoothstep(0.0, 0.015 + aa, abs(q.y))) * step(abs(t), 0.85)); // midrib
  float far = smoothstep(0.15, 0.5, aa);
  return vec4(mix(col, vec3(0.58, 0.3, 0.05), far), mix(step(h.x, cover), cover, far) * mix(leaf, 0.3, far));
}
vec4 lifeLeaves(vec2 p, float cover) {
  float px = length(fwidth(p));
  vec4 o = vec4(0.0), l;
  for (int i = 0; i < 5; i++) {
    float k = float(i);
    l = lifeLeafLayer(mat2(cos(k * 2.1), sin(k * 2.1), -sin(k * 2.1), cos(k * 2.1)) * p + k * 3.7, 0.15 + 0.02 * k, cover, px);
    o = vec4(o.rgb * (1.0 - l.a) + l.rgb * l.a, o.a * (1.0 - l.a) + l.a); // premultiplied, each layer over the last
  }
  return vec4(o.rgb / max(o.a, 1e-4), o.a);
}`;

const lin = (hex: number) => [hex >> 16, (hex >> 8) & 255, hex & 255].map((v) => toLinear(v / 255).toFixed(4)).join(", ");
/** lifeLitterAt(p): the share of the ground leaves cover at world p (m), before the surface: the season's share of the leaf map's three spreads,
 *  the thick share of it in patches (clumps of a few m, streaks along the wind, ragged edges) over a thin scatter.
 *  lifeIsRoad: a road, parking or rail fill (MAP_KINDS), where traffic keeps the leaves few. */
const LITTER_GLSL = `
uniform float lifeLitter;
uniform sampler2D lifeLeafMap;
uniform vec4 lifeLeafBox;
float lifeIsRoad(vec3 c) {
  return step(min(min(distance(c, vec3(${lin(MAP_KINDS.road.color)})), distance(c, vec3(${lin(MAP_KINDS.parking.color)}))),
    distance(c, vec3(${lin(MAP_KINDS.rail.color)}))), 0.01);
}
float lifeLitterAt(vec2 p) {
  vec3 m = texture2D(lifeLeafMap, (p - lifeLeafBox.xy) * lifeLeafBox.zw).rgb;
  // back to gain x crown share (leafmap.ts stores 1 - e^-that); a crown's leaves laid flat cover a few times its ground
  vec3 e = -log(max(1.0 - m, 0.004));
  float amt = 1.0 - exp(-lifeLitter * dot(e, vec3(5.0, 2.4, 1.4)));
  vec2 w = vec2(texture2D(lifeNoise, p / 61.0).r, texture2D(lifeNoise, mat2(0.6, -0.8, 0.8, 0.6) * p / 83.0 + 0.37).r) - 0.5;
  vec2 q = mat2(0.92, -0.39, 0.39, 0.92) * p; // along the westerly, across it
  float streak = texture2D(lifeNoise, vec2(q.x / 23.0, q.y / 5.5) + 0.6 * w).r;
  float clump = texture2D(lifeNoise, mat2(0.8, 0.6, -0.6, 0.8) * p / 3.7 + w).r;
  float rag = texture2D(lifeNoise, mat2(0.28, -0.96, 0.96, 0.28) * p / 1.1 + 0.3).r;
  // the sum rescaled to one layer's spread, so the noise quantiles hold: patches over about a share amt of the ground
  float n = 0.517 + (0.55 * streak + 0.3 * clump + 0.15 * rag - 0.517) / 0.644;
  float t = mix(0.694, 0.316, amt);
  float thick = smoothstep(t - 0.03, t + 0.07, n);
  return clamp(mix(0.08 * lifeLitter + 0.3 * amt, 0.6 + 0.4 * amt, thick) * (0.75 + 0.5 * clump), 0.0, 0.97);
}`;

const edit = (m: THREE.Material) => patch(m, "litter", (s) => {
  world(s);
  Object.assign(s.uniforms, { lifeLitter: litterU, lifeLeafMap: leafMapU, lifeLeafBox: leafBoxU });
  fragDecl(s, GROUND_GLSL, LITTER_GLSL, LEAVES_GLSL);
  // after the lawns and the snow (both right after the normal), before lighting
  s.fragmentShader = s.fragmentShader.replace("#include <emissivemap_fragment>", `#if defined( GROUND ) || defined( LIFE_LITTER )
    if (lifeLitter > 0.0) {
      float cover = lifeLitterAt(vLifeW.xz);
      #ifdef GROUND
        // shortcut: no drift along the kerbs, the road fills know no edge; give the map a kerb distance if it shows
        cover *= (1.0 - lifeIsWater(lifeBase)) * mix(mix(0.6, 0.3, lifeIsRoad(lifeBase)), 1.0, lifeIsSoft(lifeBase));
      #else
        cover *= 0.7 * smoothstep(0.75, 0.9, inverseTransformDirection(normal, viewMatrix).y);
      #endif
      vec4 lf = lifeLeaves(vLifeW.xz, cover);
      diffuseColor.rgb = mix(diffuseColor.rgb, lf.rgb, lf.a);
    }
    #endif
    #include <emissivemap_fragment>`);
});

export function litter(st: Stage) {
  const set = () => {
    const d = lookDate();
    // fall only (spring's lawns had the winter to rot them), gone under the first lasting snow
    litterU.value = LEVELS[st.level()].scenery && d.getMonth() >= 6 ? autumn(bare(d)).drop * Math.max(0, 1 - 2 * winter(d)) : 0;
    st.redraw();
  };
  set();
  st.onLevel(set);
  onClock(set);
  onSurface(edit);
  // street furniture tops (benches, tables, bins); not the piles, already leaves
  onDressed((url, ims) => {
    if (!url.startsWith("/models/_props/") || url.includes("leaf_pile")) return;
    for (const im of ims) {
      const m = im.material as THREE.Material;
      if (m.defines?.LIFE_LITTER === undefined) (m.defines = { ...m.defines, LIFE_LITTER: "" }), (m.needsUpdate = true);
    }
  });
}
