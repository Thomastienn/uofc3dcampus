// Every street light of Calgary after dark on High (data/images/city_lights.bin: scripts/fetch_city_lights.py): a point of light on each lamp,
// as games draw a city at night (GTA V: adriancourreges.com/blog/2015/11/02/gta-v-graphics-study), and the light they throw on the land past
// the campus map (lampLight.ts), a texel per 6.5 m. One draw for them all, loaded when it first gets dark. No real lights.
import * as THREE from "three";
import { RECT } from "../../../../city/web/src/night.glsl.js";
import { aroundMap } from "../../lighting/around.ts";
import { hills, loadCityGround } from "../../map/ground/city/land.ts";
import { SAT_FAR_RECT } from "../../map/ground/satellite.ts";
import { NO_AO } from "../../frame/layers.ts";
import type { Stage } from "../../stage.ts";

/** m: how high over the ground the city's lamps hang (most are 9 m davits), and how far one lights the street. */
const HANG = 8.5, REACH = 26;
const SIZE = 2048;
/** Clear air takes this much of a light's way, m. */
const AIR = 14e3;

const onCampus = (x: number, z: number) => x > RECT[0] && z > RECT[1] && x < RECT[0] + RECT[2] && z < RECT[1] + RECT[3];

/** The lamps' light on the ground round campus, a byte a texel. */
export function farPools(at: ArrayLike<number>, size = SIZE) {
  const map = new Uint8Array(size * size), [x0, z0, w, d] = SAT_FAR_RECT, r = REACH / (w / size);
  for (let i = 0; i < at.length; i += 2) {
    const u = ((at[i] - x0) / w) * size - 0.5, v = ((at[i + 1] - z0) / d) * size - 0.5;
    for (let q = Math.max(0, Math.ceil(v - r)); q <= Math.min(size - 1, v + r); q++)
      for (let p = Math.max(0, Math.ceil(u - r)); p <= Math.min(size - 1, u + r); p++) {
        const f = Math.max(0, 1 - Math.hypot(p - u, q - v) / r), k = q * size + p;
        map[k] = Math.min(255, map[k] + 210 * f * f);
      }
  }
  return map;
}

const none = new THREE.DataTexture(new Uint8Array(1), 1, 1, THREE.RedFormat);
none.needsUpdate = true;
let pools: THREE.Texture = none, hung = () => true, night = () => false;
/** Their light on the ground, or none while the lamps are switched off (Street furniture in Settings). By day the slot holds the light round each
 *  wall (lighting/around.ts): the ground reads as many textures as a shader may. */
export const farLampU = { cfFarLamp: { get value() { return night() ? (hung() ? pools : none) : aroundMap(); } } };
/** vec3 farLampAt(p): their light at p, the app's metres; none on campus, whose own map has it. Needs cfFarLamp, which lighting/around.ts declares. */
export const FAR_LAMP = `
vec3 farLampAt(vec3 p) {
  vec2 e = abs(p.xz - vec2(${RECT[0] + RECT[2] / 2}, ${RECT[1] + RECT[3] / 2})) - vec2(${RECT[2] / 2}, ${RECT[3] / 2});
  vec2 uv = (p.xz - vec2(${SAT_FAR_RECT[0]}, ${SAT_FAR_RECT[1]})) / vec2(${SAT_FAR_RECT[2]}, ${SAT_FAR_RECT[3]});
  return max(e.x, e.y) < 0.0 || uv != clamp(uv, 0.0, 1.0) ? vec3(0.0) : vec3(1.0, 0.66, 0.34) * texture(cfFarLamp, uv).r;
}`;

const vertexShader = /* glsl */ `
#include <common>
#include <logdepthbuf_pars_vertex>
attribute vec2 lamp; // m the glare reaches, and how far the hills lift it
uniform float high, dark, hills;
varying vec3 vLight;
void main() {
  vec4 at = modelViewMatrix * vec4(position + vec3(0.0, lamp.y * hills, 0.0), 1.0);
  float far = length(at.xyz), px = min(lamp.x * high * projectionMatrix[1][1] * 0.5 / max(-at.z, 0.1), 0.045 * high); // glare is in the eye: no bigger for a lamp close by
  at.xyz *= 1.0 - min(0.5, (1.0 + far * 0.01) / far); // toward the eye, out of its own lamp head and the crown it stands in
  gl_Position = projectionMatrix * at;
  #include <logdepthbuf_vertex>
  float low = (abs(cameraPosition.y - position.y) + 30.0) / far; // seen at a low angle, roofs and trees hide part of them: else the horizon adds up to a white bar
  float shown = max(px, 1.6);
  gl_PointSize = 2.0 * shown;
  // which lamps are the old sodium ones is made up: the city has changed most to LED
  float h = fract(sin(dot(position.xz, vec2(12.9898, 78.233))) * 43758.5453);
  vLight = (h < 0.16 ? vec3(1.0, 0.5, 0.17) : mix(vec3(1.0, 0.72, 0.44), vec3(1.0, 0.86, 0.7), fract(h * 7.0))) * dark * 1.5 * pow(px / shown, 0.55) * low * low / (low * low + 0.0012) * exp(-far / ${AIR.toFixed(1)});
}`;
const fragmentShader = /* glsl */ `
#include <logdepthbuf_pars_fragment>
varying vec3 vLight;
void main() {
  #include <logdepthbuf_fragment>
  float d = dot(gl_PointCoord * 2.0 - 1.0, gl_PointCoord * 2.0 - 1.0);
  gl_FragColor = vec4(vLight * (1.2 * exp(-d * 16.0) + 0.34 * exp(-d * 4.0)) * smoothstep(1.0, 0.6, d), 1.0);
}`;

export function cityLights(st: Stage, dark: { value: number }) {
  const u = { dark, hills, high: { value: 1 } }, size = new THREE.Vector2();
  const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader, fragmentShader, transparent: true, depthWrite: false, toneMapped: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }); // light added
  const layer = (at: number[], reach: number, lift?: number[]) => {
    const g = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(at, 3)).setAttribute("lamp", new THREE.Float32BufferAttribute(Array.from({ length: at.length / 3 }, (_, i) => [reach, lift?.[i] ?? 0]).flat(), 2));
    const points = new THREE.Points(g, mat);
    points.frustumCulled = false;
    points.layers.set(NO_AO);
    points.renderOrder = 200;
    points.onBeforeRender = (r) => void (u.high.value = r.getDrawingBufferSize(size).y);
    points.visible = shown();
    st.part("furniture").add(points); // hidden with the other lamps, and with the ground they stand on
    all.push(points);
    st.redraw();
  };
  const all: THREE.Points[] = [];
  const high = () => st.graphics().lighting && !st.graphics().ultra;
  const shown = () => dark.value > 0 && high();
  hung = () => st.part("furniture").visible;
  night = () => dark.value > 0;
  let asked = false;
  async function load() {
    const r = await fetch("/images/city_lights.bin");
    if (!r.ok) throw new Error(`city_lights.bin: ${r.status}`);
    const { y } = await loadCityGround(st.y);
    const at = new Int16Array(await r.arrayBuffer()), t = new THREE.DataTexture(farPools(at), SIZE, SIZE, THREE.RedFormat), pos: number[] = [], lift: number[] = [];
    for (let i = 0; i < at.length; i += 2) if (!onCampus(at[i], at[i + 1])) {
      const flat = st.y(at[i], at[i + 1]);
      pos.push(at[i], flat + HANG, at[i + 1]);
      lift.push(y(at[i], at[i + 1]) - flat);
    }
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.magFilter = THREE.LinearFilter;
    t.generateMipmaps = t.needsUpdate = true;
    pools = t;
    layer(pos, 1.7, lift);
  }
  return {
    /** The lamps' heads on campus: x, y, z each. */
    heads: (at: number[]) => layer(at, 1.5),
    update() {
      for (const p of all) p.visible = shown();
      if (asked || !shown()) return;
      asked = true;
      load().catch(() => void (asked = false)); // offline: asked again within a minute
    },
  };
}
