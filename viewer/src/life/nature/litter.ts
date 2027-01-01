// Fallen leaves on the ground through the fall, on every level but very low: blown over all of it (lawns; paths and plazas swept, roads
// lighter, water none) and the up-facing tops of the street furniture, thickening where broadleaf crowns stand near
// (leafmap.ts: spread downwind over 3-30 m), drifting against the buildings (shelter.ts) and swept off the paths into windrows
// along their edges (swept.ts), in clumps and wind streaks, drawn
// leaf by leaf up close; thick litter heaped, its lower leaves and gaps in shade. Over the lawns (grass.ts)
// and the snow (it thins out as the snow comes: only the season's last flurries lie on it).
import type * as THREE from "three";
import { MAP_KINDS } from "../../map/ground/osmGround";
import { SURFACES } from "../../map/ground/outdoor";
import type { Stage } from "../../stage";
import { bare, leavesLie } from "../clock";
import { fragDecl, world } from "../glsl";
import { lastingSnow, lookDate, onClock, onDressed, onSurface, patch, snowCover } from "../hooks";
import { autumn, GROUND_GLSL, toLinear } from "./kinds";
import { banksMapU, driftBoxU, driftInU, leafBoxU, leafMapU, sweptBoxU, sweptInU } from "./leaves";

/** How much of the season's leaves lie 0..1. */
export const litterU = { value: 0 };
/** 1 on High: a uniform and not the ground's LIT, as the grass blades and the street furniture must agree with the ground. */
const highU = { value: 0 };

/** Scattered leaves, drawn per pixel. lifeLeaves(p, cover): at world p (m), leaves over a share cover of the ground, in five
 *  layers; rgb their colour, a how much of the pixel they cover. Past a few pixels a leaf each layer shows its average, so far
 *  lawns never flicker. */
const LEAVES_GLSL = `
uniform float lifeLitterHigh; // here and not with the cover's: fragDecl puts this code before that
// High: a third of them dry and brown, all as bright as such leaves measure (a turned aspen, dry grass: USGS splib05a)
#define LEAF_MEAN mix(vec3(0.58, 0.3, 0.05), vec3(0.33, 0.205, 0.05), lifeLitterHigh)
vec4 lifeHash4(vec2 p) {
  vec4 q = fract(p.xyxy * vec4(0.1031, 0.103, 0.0973, 0.1099));
  q += dot(q, q.wzxy + 33.33);
  return fract((q.xxyz + q.yzzw) * q.zywx);
}
vec4 lifeLeafLayer(vec2 p, float s, float cover, float px, vec2 sun, out float shade) {
  vec2 id = floor(p / s), f = fract(p / s) - 0.5;
  vec4 h = lifeHash4(id + s * 97.0);
  float a = 6.2832 * h.y, c = cos(a), sn = sin(a);
  vec2 q = mat2(c, sn, -sn, c) * (f - (h.zw - 0.5) * 0.08);
  // a leaf pointed at both ends, narrow (ash) to round (aspen), its tip inside the cell however it turns
  float L = 0.45, t = q.x / L;
  float e = max(abs(q.y) - mix(0.17, 0.3, h.w) * (1.0 - t * t), abs(q.x) - L); // under 0 inside
  float aa = px / s, leaf = 1.0 - smoothstep(-aa, aa, e);
  // its shadow on the leaves under it: the leaf again, shifted away from the sun
  vec2 r = q + mat2(c, sn, -sn, c) * sun * 0.12;
  float u = r.x / L, sh = 1.0 - smoothstep(-aa, aa, max(abs(r.y) - mix(0.17, 0.3, h.w) * (1.0 - u * u), abs(r.x) - L));
  // linear: aspen and ash gold to amber, a few rusty maple reds, the oldest brown
  vec3 col = h.z < 0.4 ? mix(vec3(0.78, 0.5, 0.05), vec3(0.7, 0.36, 0.03), h.w)
    : h.z < 0.7 ? vec3(0.62, 0.27, 0.03) : h.z < 0.82 ? vec3(0.5, 0.09, 0.02) : vec3(0.3, 0.15, 0.05);
  col = mix(col, fract(h.x * 31.7) < 0.3 ? vec3(0.23, 0.145, 0.06) : col * 0.95, lifeLitterHigh);
  col *= (0.8 + 0.4 * fract(h.x * 7.13)) * (1.0 - 0.35 * (1.0 - smoothstep(0.0, 0.015 + aa, abs(q.y))) * step(abs(t), 0.85)); // midrib
  float far = smoothstep(0.15, 0.5, aa);
  shade = step(h.x, cover) * sh * (1.0 - far);
  return vec4(mix(col, LEAF_MEAN, far), mix(step(h.x, cover), cover, far) * mix(leaf, 0.3, far));
}
vec4 lifeLeaves(vec2 p, float cover, float depth) {
  float px = length(fwidth(p)), sh;
  // past 0.12 m/px every layer's far == 1.0: analytical limit skips the 5-layer trig + hash loop from campus view
  if (px > 0.12) {
    float a = 1.0 - pow(1.0 - 0.3 * cover, 5.0), grain = 1.0;
    if (lifeLitterHigh > 0.0) {
      // or it is one flat sheet of colour; grains under a pixel's size, or they show as squares
      float fine = 0.4 * sqrt(length(dFdx(p)) * length(dFdy(p))), g = 0.6 * lifeSpeck(p, fine) + 1.2 * (lifeN(mat2(0.8, 0.6, -0.6, 0.8) * p / 2.3).g + lifeN(mat2(0.28, -0.96, 0.96, 0.28) * p / 3.1).r - 1.0);
      a = clamp(a * (1.0 + 0.9 * g), 0.0, 1.0), grain = 1.0 + 0.6 * g;
    }
    return vec4(LEAF_MEAN * grain * mix(vec3(1.0), vec3(0.88, 0.84, 0.8), depth), a);
  }
  vec4 o = vec4(0.0), l;
  for (int i = 0; i < 5; i++) {
    float k = float(i);
    mat2 m = mat2(cos(k * 2.1), sin(k * 2.1), -sin(k * 2.1), cos(k * 2.1));
    l = lifeLeafLayer(m * p + k * 3.7, 0.15 + 0.02 * k, cover, px, m * vec2(-0.83, 0.55), sh); // toward the sun (stage.ts)
    // in a thick heap the lower leaves lie darker and browner, in the shade of those over them
    l.rgb *= mix(vec3(1.0), mix(vec3(0.7, 0.6, 0.52), vec3(1.0), k / 4.0), depth);
    o.rgb *= 1.0 - 0.3 * depth * sh;
    o = vec4(o.rgb * (1.0 - l.a) + l.rgb * l.a, o.a * (1.0 - l.a) + l.a); // premultiplied, each layer over the last
  }
  return vec4(o.rgb / max(o.a, 1e-4), o.a);
}`;

const lin = (hex: number) => [hex >> 16, (hex >> 8) & 255, hex & 255].map((v) => toLinear(v / 255).toFixed(4)).join(", ");
const WHEELS = [...new Set([MAP_KINDS.road.color, MAP_KINDS.parking.color, MAP_KINDS.rail.color, ...Object.values(SURFACES.road!), ...Object.values(SURFACES.parking!)])];
/** lifeLitterAt(p, heap): the share of the ground leaves cover at world p (m), before the surface: the season's share of the leaf
 *  map's three spreads, deepened in the drifts, the thick share of it in patches (clumps of a few m,
 *  streaks along the wind, soft ragged edges, all warped so no grid shows) over a thin scatter, thicker on some lawns where the wind blew more; heap a thick litter's brightness, its clumps' tops
 *  lighter.
 *  lifeIsRoad: a road, parking or rail fill of any surface (WHEELS), where traffic keeps the leaves few. */
const LITTER_GLSL = `
uniform float lifeLitter;
uniform sampler2D lifeLeafMap;
uniform vec4 lifeLeafBox;
uniform sampler2D lifeBanks; // the drifts and the windrows, in lifeDriftIn and lifeSweptIn of it
uniform vec4 lifeDriftBox, lifeDriftIn, lifeSweptBox, lifeSweptIn;
float lifeIsRoad(vec3 c) {
  return step(${WHEELS.map((h) => `distance(c, vec3(${lin(h)}))`).reduce((a, b) => `min(${a}, ${b})`)}, 0.01);
}
float lifeLitterAt(vec2 p, out float heap) {
  vec3 m = texture2D(lifeLeafMap, (p - lifeLeafBox.xy) * lifeLeafBox.zw).rgb;
  // back to gain x crown share (leafmap.ts stores 1 - e^-that); a crown's leaves laid flat cover a few times its ground
  vec3 e = -log(max(1.0 - m, 0.004));
  // the wind leaves more on some lawns than others: the blown share wanders over a few hundred metres
  float wide = smoothstep(0.3, 0.75, lifeN(mat2(0.96, 0.28, -0.28, 0.96) * p / 290.0 + 0.41).r);
  // blown leaves lie in a thin scatter; only the crowns' share (and the drifts below) gather in thick patches
  float blown = lifeLitter * mix(0.04, 0.2, wide);
  vec3 near = mix(vec3(4.0, 1.7, 0.7), vec3(3.0, 1.4, 0.55), lifeLitterHigh); // High: thick under the crowns, a greener lawn between them
  float amt = 1.0 - exp(-lifeLitter * dot(e, near));
  vec2 w = lifeN(p / 71.0).rg - 0.5;
  // a quicker warp, over a few clumps: without it the 3.7 m clumps and 5.5 m streaks tile in a visible grid
  vec2 v = lifeN(mat2(0.8, 0.6, -0.6, 0.8) * p / 15.0 + 0.21).rg - 0.5;
  vec2 q = mat2(0.92, -0.39, 0.39, 0.92) * p, q2 = mat2(0.99, -0.14, 0.14, 0.99) * q; // along the westerly, across it; a gust off it
  float streak = 0.6 * lifeN(vec2(q.x / 23.0, q.y / 5.5) + 0.6 * w + 0.8 * v).r
    + 0.4 * lifeN(vec2(q2.x / 37.0, q2.y / 8.3) - 0.6 * w.yx - 0.7 * v + 0.5).g;
  vec2 c = mat2(0.8, 0.6, -0.6, 0.8) * p / 3.7 + w + 0.6 * v;
  float clump = lifeN(c).r;
  float rag = lifeN(mat2(0.28, -0.96, 0.96, 0.28) * p / 1.1 + 0.3 + v).g;
  vec2 d = (p - lifeDriftBox.xy) * lifeDriftBox.zw;
  float drift = textureLod(lifeBanks, lifeDriftIn.xy + d * lifeDriftIn.zw, 0.0).r * step(0.0, min(d.x, d.y)) * step(max(d.x, d.y), 1.0);
  // the leaves blown off the paths, in a windrow along each edge (swept.ts), as many as fell near it
  vec2 sw = (p - lifeSweptBox.xy) * lifeSweptBox.zw;
  float edge = texture2D(lifeBanks, lifeSweptIn.xy + sw * lifeSweptIn.zw).r * step(0.0, min(sw.x, sw.y)) * step(max(sw.x, sw.y), 1.0);
  drift = max(drift, edge * min(1.0, 0.2 + 2.0 * amt));
  amt = 1.0 - (1.0 - amt) * (1.0 - lifeLitter * drift * (0.6 + 0.8 * rag));
  // the clumps' tops a little brighter than their thin parts; no slope shading, the noise's slopes read as swirls of mud
  heap = mix(0.85, 1.05, smoothstep(0.3, 0.7, clump));
  // the sum rescaled to one layer's spread, so the noise quantiles hold: patches over about a share amt of the ground
  float n = 0.517 + (0.55 * streak + 0.3 * clump + 0.15 * rag - 0.517) / 0.52;
  float t = mix(0.83, 0.32, amt); // with no crowns near, the soft edge stays past the noise: no patch
  float thick = smoothstep(t - 0.1, t + 0.12, n); // soft edges: hard ones read as blotches from above
  return clamp(mix(0.04 * lifeLitter + blown + 0.2 * amt, 0.6 + 0.4 * amt, thick) * (0.75 + 0.5 * clump), 0.0, 0.97);
}`;

const edit = (m: THREE.Material) => patch(m, "litter", (s) => {
  world(s);
  Object.assign(s.uniforms, { lifeLitter: litterU, lifeLitterHigh: highU,lifeLeafMap: leafMapU, lifeLeafBox: leafBoxU, lifeBanks: banksMapU, lifeDriftBox: driftBoxU, lifeDriftIn: driftInU, lifeSweptBox: sweptBoxU, lifeSweptIn: sweptInU });
  fragDecl(s, GROUND_GLSL, LITTER_GLSL, LEAVES_GLSL);
  // after the lawns and the snow (snow applies right before emissivemap_fragment), before lighting
  s.fragmentShader = s.fragmentShader.replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
    #if defined( GROUND ) || defined( LIFE_LITTER )
    if (lifeLitter > 0.0) {
      #ifdef GROUND
        float isW = lifeIsWater(lifeBase);
        if (isW < 0.5) {
          float heap, cover = lifeLitterAt(vLifeW.xz, heap);
          // shortcut: no drift along the kerbs, the road fills know no edge; give the map a kerb distance if it shows
          // paths and plazas swept, a few strays left; roads kept fairly clear by the traffic
          cover *= mix(mix(0.12, 0.3, lifeIsRoad(lifeBase)), 1.0, lifeIsSoft(lifeBase));
          float depth = smoothstep(0.55, 0.95, cover);
          vec4 lf = lifeLeaves(vLifeW.xz, cover, depth);
          // the ground through a thick litter's gaps lies in its shade
          diffuseColor.rgb = mix(diffuseColor.rgb * (1.0 - 0.3 * depth), lf.rgb * mix(1.0, heap, depth), lf.a);
        }
      #else
        float upL = inverseTransformDirection(normal, viewMatrix).y;
        if (upL > 0.75) {
          float heap, cover = lifeLitterAt(vLifeW.xz, heap) * 0.7 * smoothstep(0.75, 0.9, upL);
          float depth = smoothstep(0.55, 0.95, cover);
          vec4 lf = lifeLeaves(vLifeW.xz, cover, depth);
          diffuseColor.rgb = mix(diffuseColor.rgb * (1.0 - 0.3 * depth), lf.rgb * mix(1.0, heap, depth), lf.a);
        }
      #endif
    }
    #endif`);
});

export function litter(st: Stage) {
  const set = () => {
    const d = lookDate(), g = st.graphics();
    highU.value = g.lighting && !g.ultra ? 1 : 0;
    // fall only (spring's lawns had the winter to rot them), gone with the first lasting snow
    litterU.value = leavesLie(d, 0, lastingSnow()) ? autumn(bare(d)).drop * Math.max(0, 1 - 2 * snowCover(d)) : 0;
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
