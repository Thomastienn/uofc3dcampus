// The space of the floors walked in Explore, left out of every building's outside model. The models do not match the plans to
// the metre: without this a neighbour's outer wall can stand in a hallway. One shader edit, off (one test of a uniform) on the map.
import * as THREE from "three";
import type { Point } from "../../../../schema/floorplan";
import { fragDecl, world } from "../../life/glsl.ts";
import { onSurface, patch } from "../../life/hooks.ts";

const uniforms = {
  cfCarve: { value: null as THREE.Texture | null },
  cfCarveRect: { value: new THREE.Vector4(0, 0, 1, 1) },
  /** Low and high world y of the first floor and those level with it (red in the map), then of the others (green). */
  cfCarveY: { value: new THREE.Vector4() },
};

const DECL = `
uniform sampler2D cfCarve;
uniform vec4 cfCarveRect;
uniform vec4 cfCarveY;`;
const BODY = `
if (cfCarveY.y > cfCarveY.x) {
  vec2 carveUv = (vLifeW.xz - cfCarveRect.xy) / cfCarveRect.zw;
  if (carveUv == clamp(carveUv, 0.0, 1.0)) {
    vec2 carve = texture2D(cfCarve, carveUv).rg;
    if (carve.r > 0.5 && vLifeW.y > cfCarveY.x && vLifeW.y < cfCarveY.y || carve.g > 0.5 && vLifeW.y > cfCarveY.z && vLifeW.y < cfCarveY.w) discard;
  }
}
#include <clipping_planes_fragment>`;

/** Whether world x, z lies in a carved floor's outline or pits, at any height: the ground and what falls stay out of the rooms. */
const IN = `${DECL}
bool cfCarved(vec2 xz) {
  if (cfCarveY.y <= cfCarveY.x) return false;
  vec2 at = (xz - cfCarveRect.xy) / cfCarveRect.zw;
  vec3 c = texture2D(cfCarve, at).rgb;
  return at == clamp(at, 0.0, 1.0) && max(c.r, max(c.g, c.b)) > 0.5;
}`;
export const carveArea = { uniforms, glsl: IN };

/** Materials not cut at every height: the buildings, carved by storey (below), and the rooms' own models. */
const kept = new WeakSet<THREE.Material>();
/** Keep a room's model whole: it loads as the outdoor ones do (exterior.ts loadGlb). */
export function indoorModel(m: THREE.Material) {
  if (kept.has(m)) return;
  kept.add(m);
  patch(m, "room", () => {}); // its own shader: the key tells it from the cut ones
}
/** Cut the carved floors and pits out of what m draws: a tree or a bike rack mapped over a building stays out of its rooms. */
export const cutOut = (m: THREE.Material) => patch(m, "cut", (s) => {
  if (kept.has(m)) return;
  world(s);
  Object.assign(s.uniforms, uniforms);
  s.fragmentShader = s.fragmentShader
    .replace("#include <logdepthbuf_pars_fragment>", `#include <logdepthbuf_pars_fragment>${IN}`) // these two: a ShadowMaterial has no clipping planes
    .replace("#include <logdepthbuf_fragment>", "#include <logdepthbuf_fragment>\nif (cfCarved(vLifeW.xz)) discard;");
});
onSurface(cutOut); // the ground and all that stands or moves on it

/** Let a building exterior's material be carved, once (exterior.ts, as it packs the models). */
export function carved(m: THREE.Material) {
  if (kept.has(m)) return;
  kept.add(m);
  patch(m, "carve", (s) => {
    world(s);
    fragDecl(s, DECL);
    Object.assign(s.uniforms, uniforms);
    s.fragmentShader = s.fragmentShader.replace("#include <clipping_planes_fragment>", BODY);
  });
}

const EDGE = 0.15, STEP = 0.1, SIZE = 2048, LEVEL = 1; // m carved past the outline (a wall's thickness), m and most pixels of the map, m between floors that count as level
/** A storey: its outline as [ax, az, bx, bz, ...] closed runs, and its low and high world y. `pit`: outlines of its spaces
 *  reaching below the ground (a void in the floor is no part of its outline), cut out of the ground alone (blue in the map). */
export interface Storey { id: string; outline: Float32Array; low: number; high: number; pit: Point[][] }
let shown = "";
/** Carve these floors, the walked one first, out of the outside models; none on the map. */
export function carve(floors: Storey[]) {
  const key = [floors[0]?.id, ...floors.slice(1).map((f) => f.id).sort()].join(" ").trim();
  if (key === shown) return;
  shown = key;
  uniforms.cfCarve.value?.dispose();
  uniforms.cfCarve.value = null;
  uniforms.cfCarveY.value.set(0, 0, 0, 0);
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (const { outline } of floors) for (let i = 0; i < outline.length; i += 2) {
    x0 = Math.min(x0, outline[i]), x1 = Math.max(x1, outline[i]);
    z0 = Math.min(z0, outline[i + 1]), z1 = Math.max(z1, outline[i + 1]);
  }
  if (!(x1 > x0)) return;
  x0 -= 1, z0 -= 1, x1 += 1, z1 += 1;
  const scale = Math.min(1 / STEP, SIZE / Math.max(x1 - x0, z1 - z0));
  const canvas = Object.assign(document.createElement("canvas"), { width: Math.ceil((x1 - x0) * scale), height: Math.ceil((z1 - z0) * scale) });
  const c = canvas.getContext("2d")!;
  c.setTransform(scale, 0, 0, scale, -x0 * scale, -z0 * scale);
  c.globalCompositeOperation = "lighter";
  c.lineWidth = 2 * EDGE;
  const bands = [[Infinity, -Infinity], [Infinity, -Infinity]]; // m: low and high of the red and the green floors
  for (const { outline: o, low, high, pit } of floors) {
    const k = +(Math.abs(low - floors[0].low) > LEVEL), band = bands[k];
    const path = new Path2D();
    for (let i = 0; i < o.length; i += 4) {
      if (!i || o[i] !== o[i - 2] || o[i + 1] !== o[i - 1]) path.moveTo(o[i], o[i + 1]);
      path.lineTo(o[i + 2], o[i + 3]);
    }
    c.fillStyle = c.strokeStyle = k ? "#00ff00" : "#ff0000";
    c.fill(path, "evenodd");
    c.stroke(path);
    c.fillStyle = "#0000ff";
    for (const ring of pit) {
      c.beginPath();
      for (const [x, z] of ring) c.lineTo(x, z);
      c.fill();
    }
    band[0] = Math.min(band[0], low), band[1] = Math.max(band[1], high);
  }
  uniforms.cfCarveY.value.set(...bands[0] as [number, number], ...(bands[1][0] < bands[1][1] ? bands[1] : [0, 0]) as [number, number]);
  const map = new THREE.CanvasTexture(canvas);
  map.flipY = false;
  map.generateMipmaps = false;
  map.minFilter = THREE.LinearFilter;
  uniforms.cfCarve.value = map;
  uniforms.cfCarveRect.value.set(x0, z0, canvas.width / scale, canvas.height / scale);
}
