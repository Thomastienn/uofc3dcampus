// Night on every level but very low: lit windows (some dark, some cool), glowing street-lamp heads and soft warm pools of light under them.
// No real lights and no bloom: emissive shader edits and additive discs, all scaled by one shared night uniform.
import * as THREE from "three";
import type { Stage } from "../../stage";
import { daylight, sunAt } from "../clock";
import { lookDate, onClock, onDressed, onSurface, patch } from "../hooks";
import { lampPools } from "./lampPools";

/** 0 by day (and always on very low), 1 at night; every edit here reads it. */
export const dark = { value: 0 };
/** Declare cfNight once: a trim-atlas lamp gets both the window and the lamp edit. */
const decl = (frag: string) => (frag.includes("uniform float cfNight;") ? frag : frag.replace("#include <common>", "#include <common>\nuniform float cfNight;"));

const winVert = /* glsl */ `
vec4 cfW = vec4(transformed, 1.0);
vec3 cfN = objectNormal;
#if defined( USE_BATCHING )
cfW = batchingMatrix * cfW;
cfN = mat3(batchingMatrix) * cfN;
#elif defined( USE_INSTANCING )
cfW = instanceMatrix * cfW;
cfN = mat3(instanceMatrix) * cfN;
#endif
cfW = modelMatrix * cfW;
cfN = normalize(mat3(modelMatrix) * cfN);
vec2 cfH = abs(cfN.y) > 0.7 ? vec2(1.0, 0.0) : normalize(cfN.xz);
cfCell = vec3(dot(cfW.xz, vec2(-cfH.y, cfH.x)), cfW.y, dot(cfW.xz, cfH));`;

// facade_trim's MR map has a window mask in R (models/_shared/make_trim.py): its mipmaps are the window coverage, so far
// facades dim smoothly, where matching the window's metalness/roughness lost them once mips blend them with the wall; glass is all window
const winFrag = (glass: boolean) => /* glsl */ `
if (cfNight > 0.0) {
  float cfMask = 0.0;
  ${glass ? "cfMask = 1.0;" : "\n#ifdef USE_METALNESSMAP\n  cfMask = texelMetalness.r;\n#endif\n"}
  // a room: two or so windows wide, a storey high, on one wall
  vec3 cfC = floor(cfCell / vec3(6.0, 3.8, 3.0));
  float cfA = fract(sin(dot(cfC, vec3(12.9898, 78.233, 37.719))) * 43758.5453);
  float cfB = fract(sin(dot(cfC, vec3(39.346, 11.135, 83.155))) * 24634.6345);
  vec3 cfTint = cfA > 0.75 ? vec3(0.75, 0.85, 1.0) : vec3(1.0, 0.78, 0.5);
  totalEmissiveRadiance += cfNight * cfMask * step(0.35, cfA) * (0.6 + 0.4 * cfB) * 0.9 * cfTint;
}`;

function windows(m: THREE.Material) {
  if (!(m instanceof THREE.MeshStandardMaterial)) return;
  const glass = /^cf_glass_(?!spandrel)/.test(m.name);
  if (!glass && !(m.name === "facade_trim" && m.metalnessMap)) return;
  patch(m, glass ? "nightG" : "nightT", (s) => {
    s.uniforms.cfNight = dark;
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 cfCell;")
      .replace("#include <project_vertex>", "#include <project_vertex>\n" + winVert);
    s.fragmentShader = decl(s.fragmentShader).replace("#include <common>", "#include <common>\nvarying vec3 cfCell;")
      .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n" + winFrag(glass));
  });
}

/** The lamp lens (models/_props/propparts.py LAMP_LENS, warm white) by its vertex colour: the poles are black or galvanised, the banners redder. */
const lens = /* glsl */ `
#if defined( USE_COLOR ) || defined( USE_COLOR_ALPHA )
totalEmissiveRadiance += cfNight * step(0.7, vColor.r) * step(vColor.r * 0.8, vColor.g) * step(vColor.b, vColor.r * 0.95) * vec3(1.0, 0.8, 0.55) * 4.0;
#endif`;
const LAMPS = /\/(road_)?lamp\.glb$/;

export function night(st: Stage) {
  onSurface(windows);
  const lit = new WeakSet<THREE.Material>();
  const pools = lampPools(st, dark);
  onDressed((url, ims) => {
    if (!LAMPS.test(url)) return;
    pools(url, ims);
    const m = ims[0].material as THREE.Material;
    if (lit.has(m)) return;
    lit.add(m);
    patch(m, "lamp", (s) => {
      s.uniforms.cfNight = dark;
      s.fragmentShader = decl(s.fragmentShader)
        .replace("#include <emissivemap_fragment>", "#include <emissivemap_fragment>\n" + lens);
    });
  });
  const update = () => {
    dark.value = st.graphics().scenery ? 1 - daylight(sunAt(lookDate()).elevation) : 0;
    st.redraw();
  };
  update();
  setInterval(update, 60e3);
  st.onLevel(update);
  onClock(update);
}
