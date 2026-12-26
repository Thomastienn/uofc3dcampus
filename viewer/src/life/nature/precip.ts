// Falling snow and rain while the live weather says so (life/conditions.ts for how much): soft flakes drifting downwind with
// the clouds and swaying, or thin faint streaks slanted a little by the wind. A few thousand in a BOX cube ahead of the camera,
// each from its own random seed, faded out toward the cube's edge and right at the lens so nothing pops; all in the vertex
// shader off one time uniform, one draw call. Only where the scene moves (frozen streaks look like a bug), never into opened
// buildings, and nothing is built until something falls.
import * as THREE from "three";
import { NO_AO } from "../../post";
import { carveArea } from "../../explore/indoor/carve";
import type { Stage } from "../../stage";
import { fallAmount, fallCount } from "../conditions";
import { indoors, liveWeather } from "../hooks";
import { FROM_W } from "../light/cloudShadows";
import { wetness, wetU } from "./ground/wet";

/** m: the cube the fall fills, centred this share of it ahead of the camera. */
const BOX = 32, AHEAD = 0.3;
/** Flakes or drops at full amount on high. */
const SNOW = 10000, RAIN = 6000;
const SNOW_RGB = new THREE.Color(0.95, 0.96, 1), RAIN_RGB = new THREE.Color(0.8, 0.84, 0.9);
const u = {
  pT: { value: 0 }, pAt: { value: new THREE.Vector3() }, pWind: { value: new THREE.Vector2() }, pRain: { value: 0 },
  /** m per CSS pixel at 1 m from the camera. */
  pPx: { value: 1e-3 }, pAlpha: { value: 1 }, pTint: { value: new THREE.Color() },
};

const B = BOX.toFixed(1);
const vertexShader = /* glsl */ `${carveArea.glsl}
uniform float pT, pRain, pPx, pAlpha;
uniform vec3 pAt;
uniform vec2 pWind;
attribute vec4 seed;
varying vec2 vUv;
varying float vA;
void main() {
  vec4 s = seed;
  // its own fall: snow 0.5-1.3 m/s riding the wind, rain 6-9 m/s slanted less by it
  float vy = pRain > 0.5 ? 6.0 + 3.0 * s.w : 0.5 + 0.8 * s.w;
  vec3 vel = vec3(pWind * (pRain > 0.5 ? 0.4 : 0.6 + 0.8 * s.z), -vy).xzy;
  vec3 p = s.xyz * ${B} + vel * pT;
  // a flake sways at its own pace
  p.xz += (1.0 - pRain) * (0.2 + 0.4 * s.x) * vec2(sin(pT * (0.7 + 0.9 * s.y) + 6.28 * s.z), sin(pT * (0.5 + 0.8 * s.w) + 6.28 * s.x));
  // the copy of the cube tiling the world round pAt; each time round in y it lands somewhere new in xz (out at the faded edge)
  vec3 q = p - pAt + 0.5 * ${B};
  float k = floor(q.y / ${B});
  q.xz += fract(sin(vec2(k * 12.9898 + s.x * 78.233, k * 39.346 + s.y * 11.135)) * 43758.5453) * ${B};
  vec3 w = pAt + mod(q, ${B}) - 0.5 * ${B};
  vA = pAlpha * (1.0 - smoothstep(0.3 * ${B}, 0.48 * ${B}, distance(w, pAt))) * smoothstep(0.5, 3.0, distance(w, cameraPosition));
  if (cfCarved(w.xz)) vA = 0.0; // seen through the windows of a floor walked in Explore, not in its rooms
  vec4 mv = viewMatrix * vec4(w, 1.0);
  float px = pPx * -mv.z;
  vUv = position.xy;
  if (pRain > 0.5) {
    // a streak as long as it falls in 1/40 s, 2 mm wide but never under 1.5 px (then fainter, as thin as it is)
    vec3 sv = mat3(viewMatrix) * vel * 0.025;
    float wd = max(0.002, 1.5 * px);
    vec2 dir = normalize(sv.xy + vec2(0.0, 1e-4));
    mv.xyz += sv * position.y;
    mv.xy += vec2(dir.y, -dir.x) * position.x * wd; // this side of dir keeps the quad facing front (not culled)
    vA *= 1.2 * sqrt(0.002 / wd);
  } else {
    // a flake 1-3 cm, never under 3 px: smaller ones fainter instead
    float r = 0.01 + 0.02 * s.y, sz = max(r, 3.0 * px);
    mv.xy += position.xy * sz;
    vA *= 0.9 * sqrt(r / sz);
  }
  gl_Position = projectionMatrix * mv;
}`;

const fragmentShader = /* glsl */ `
uniform float pRain;
uniform vec3 pTint;
varying vec2 vUv;
varying float vA;
void main() {
  float a = vA * (pRain > 0.5 ? (1.0 - abs(vUv.x)) * (1.0 - smoothstep(0.15, 0.5, abs(vUv.y))) : 1.0 - smoothstep(0.1, 0.5, length(vUv)));
  if (a < 0.004) discard;
  gl_FragColor = vec4(pTint, a);
}`;

/** One quad, instanced SNOW times with a random seed each. */
function geometry() {
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute([-0.5, -0.5, 0, 0.5, -0.5, 0, 0.5, 0.5, 0, -0.5, 0.5, 0], 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  const seed = new Float32Array(Math.max(SNOW, RAIN) * 4);
  for (let i = 0; i < seed.length; i++) seed[i] = Math.random();
  g.setAttribute("seed", new THREE.InstancedBufferAttribute(seed, 4));
  g.instanceCount = 0;
  return g;
}

const lum = (c: THREE.Color) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;

/** Returns the call that rereads the weather: life.ts makes it on each poll and onClock (amounts alone fire no onClock). */
export function precip(st: Stage) {
  const { camera } = st, still = matchMedia("(prefers-reduced-motion: reduce)");
  const fwd = new THREE.Vector3(), base = new THREE.Color(), day = lum(new THREE.Color(st.HAZE));
  let mesh: THREE.Mesh<THREE.InstancedBufferGeometry, THREE.ShaderMaterial> | null = null, k = 0, max = 0;
  const set = () => {
    const w = liveWeather();
    k = fallAmount(w);
    wetU.lifeSoaked.value = wetness(w);
    wetU.lifeDrops.value = 0;
    if (w && k && !mesh) {
      mesh = new THREE.Mesh(geometry(), new THREE.ShaderMaterial({ uniforms: { ...u, ...carveArea.uniforms }, vertexShader, fragmentShader, transparent: true, depthWrite: false, toneMapped: false }));
      mesh.frustumCulled = false; // placed in the shader
      mesh.layers.set(NO_AO);
      st.scene.add(mesh);
    }
    if (mesh) mesh.visible = k > 0;
    if (w && k) {
      const rain = w.falling === "rain";
      u.pRain.value = +rain;
      max = rain ? RAIN : SNOW;
      u.pAlpha.value = 0.5 + 0.5 * k;
      base.copy(rain ? RAIN_RGB : SNOW_RGB);
      // with the clouds (cloudShadows.ts): 0.4-4 m/s
      u.pWind.value.copy(FROM_W).multiplyScalar(-Math.min(4, Math.max(0.4, (w.wind / 3.6) * 0.6)));
    }
    st.redraw();
  };
  set();
  // every frame it moves, else before each frame that renders: Moving scenery and the view (indoors) change without onLevel
  st.animate((t) => {
    if (!mesh || !k) return;
    const n = still.matches || indoors() ? 0 : fallCount(st.graphics(), k, max);
    mesh.visible = n > 0;
    wetU.lifeDrops.value = n ? u.pRain.value * k : 0;
    if (!n) return;
    mesh.geometry.instanceCount = n;
    u.pT.value = t;
    wetU.lifeDropT.value = t;
    u.pAt.value.copy(camera.position).addScaledVector(camera.getWorldDirection(fwd), AHEAD * BOX);
    u.pPx.value = (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2)) / Math.max(1, st.renderer.domElement.clientHeight);
    // dimmed with the fog as the light goes, so flakes do not glow at night
    u.pTint.value.copy(base).multiplyScalar(THREE.MathUtils.clamp(lum(st.fog.color) / day, 0.25, 1));
  });
  return set;
}
