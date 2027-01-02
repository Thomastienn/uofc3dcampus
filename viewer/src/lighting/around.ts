// The light a wall gets from what stands before it, on High: sky where that is open, and what the sun lights there sends back, in its colour.
// The campus is drawn once from straight above, as colour and height (a reflective shadow map from the sky's side: Dachsbacher and Stamminger
// 2005; its sky visibility as in Ghost of Tsushima, Patry 2021), lit anew when the sun moves, and its small copies are the light and the
// height round each spot. So every surface reads three texels for it, and nothing is drawn twice per frame.
import * as THREE from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { NO_AO } from "../frame/layers.ts";

/** What of the campus it covers, app x, z, width and depth in m, and m a texel. */
const RECT = [-850, -780, 1856, 1568], TEXEL = 2;
/** m over the ground plane the picture is taken from and down to. */
const TOP = 220, BOTTOM = -80;
/** Light the surfaces are drawn under, so that white ones stay in range. */
const EVEN = 0.8;

/** Where the sun stands (degrees up) when it starts to count and when it does in full: after dark the same texture slot holds the city's lamps. */
const LOW = 6.5, WHOLE = 12;

const none = new THREE.DataTexture(new Uint8Array(4), 1, 1);
none.needsUpdate = true;
/** light: what flat ground sends back up, a: m up, as `cfFarLamp` holds it by day (life/light/cityLights.ts); cfFront: how much it counts, 0..1. */
export const aroundU = { cfFront: { value: 0 } };
let light: THREE.Texture = none;
export const aroundMap = () => light;
/** How much it counts with the sun e degrees up. */
let wanted = 0, ready = false, stale = false;
/** Whether it counts now: by night the lamps and lit windows would be in it. */
export const aroundCounts = () => wanted > 0;
export const aroundSun = (e: number) => {
  wanted = THREE.MathUtils.smoothstep(e, LOW, WHOLE);
  stale = true;
  aroundU.cfFront.value = ready ? wanted : 0;
};

/** vec3 cfAround(p, n): irradiance at p (the app's metres) on a face looking along n. Needs cfSkyE and cfBounceE. */
export const AROUND = `
uniform float cfFront;
uniform sampler2D cfFarLamp;
/** m up of what stands at p, seen from above; far down where the map has none. */
float cfTall(vec2 p) {
  vec2 uv = (p - vec2(${RECT[0]}.0, ${RECT[1]}.0)) / vec2(${RECT[2]}.0, ${RECT[3]}.0);
  return uv == clamp(uv, 0.0, 1.0) ? textureLod(cfFarLamp, uv, 0.0).a : -1e3;
}
vec3 cfAround(vec3 p, vec3 n) {
  float up = 0.5 + 0.5 * n.y;
  vec3 even = mix(cfBounceE, cfSkyE, up * up); // squared: what stands round a wall hides half its sky
  if (cfFront <= 0.0) return even;
  vec2 uv = (p.xz - vec2(${RECT[0]}.0, ${RECT[1]}.0)) / vec2(${RECT[2]}.0, ${RECT[3]}.0), way = n.xz / vec2(${RECT[2]}.0, ${RECT[3]}.0), edge = min(uv, 1.0 - uv);
  float here = cfFront * smoothstep(0.0, 0.04, min(edge.x, edge.y));
  if (here <= 0.0) return even;
  // whole levels: between two, each read costs twice. Ground gets nothing from below, and only what is broad hides its sky
  vec4 a = vec4(0.0, 0.0, 0.0, -1e3), b = a, c = textureLod(cfFarLamp, uv + way * 44.0, 4.0);
  if (n.y < 0.95) a = textureLod(cfFarLamp, uv + way * 6.0, 1.0), b = textureLod(cfFarLamp, uv + way * 16.0, 3.0);
  vec3 over = vec3(a.a, b.a, c.a) - p.y; // what stands there, over this spot
  float rise = max(max(over.x / 7.0, over.y / 17.0), max(over.z / 46.0, 0.0)), open = 1.0 - rise / sqrt(1.0 + rise * rise);
  // a roof over this spot shows it its walls, not its top
  vec3 seen = mix(vec3(1.0), vec3(0.35), smoothstep(vec3(0.0), vec3(3.0), over));
  vec3 below = PI * (a.rgb * seen.x * 0.5 + b.rgb * seen.y * 0.32 + c.rgb * seen.z * 0.18);
  return mix(even, cfSkyE * up * open + below * (1.0 - up) + cfBounceE * up * (1.0 - open), here);
}`;

const vertexShader = "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }";
const pass = (uniforms: Record<string, THREE.IUniform>, fragmentShader: string) =>
  new FullScreenQuad(new THREE.ShaderMaterial({ uniforms, vertexShader, fragmentShader, depthTest: false, depthWrite: false, blending: THREE.NoBlending }));
const map = () => new THREE.WebGLRenderTarget(RECT[2] / TEXEL, RECT[3] / TEXEL, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });

interface Light { cfGrade: { value: number }; cfSunK: { value: THREE.Vector3 }; cfSkyE: { value: THREE.Vector3 }; cfBounceE: { value: THREE.Vector3 }; cfMist: { value: number }; cfSunFrom: { value: THREE.Vector3 } }

/** Whether the light differs enough to light the map anew: the sun by about half a degree, or its light or the sky's by 2 %. The live clock asks every minute. */
export const shifted = (was: number[], now: number[]) => now.some((v, i) => !(Math.abs(v - was[i]) <= (i < 3 ? 0.008 : 0.02 * Math.abs(was[i]))));

/** Draws the map. u: grade.ts's light; flat: what the sun and the sky give flat ground, over pi; hide: what is not to be in it. */
export function around(renderer: THREE.WebGLRenderer, scene: THREE.Scene, u: Light, flat: { sun: THREE.IUniform<THREE.Vector3>; sky: THREE.IUniform<THREE.Vector3> }) {
  // from above, the picture's up is north (-z)
  const camera = new THREE.OrthographicCamera(-RECT[2] / 2, RECT[2] / 2, RECT[3] / 2, -RECT[3] / 2, 1, TOP - BOTTOM);
  camera.position.set(RECT[0] + RECT[2] / 2, TOP, RECT[1] + RECT[3] / 2);
  camera.rotation.x = -Math.PI / 2;
  camera.layers.enable(NO_AO);
  camera.updateMatrixWorld();
  // the kind of target High's frames go to (frame/passes.ts), so no material needs another shader for it
  const shot = Object.assign(new THREE.WebGLRenderTarget(1, 1, { depthTexture: new THREE.DepthTexture(1, 1), internalFormat: "RGBA8", colorSpace: THREE.SRGBColorSpace }), { isXRRenderTarget: true });
  let plain: THREE.WebGLRenderTarget | undefined, lit: THREE.WebGLRenderTarget | undefined, under: number[] = [];
  const pack = pass({ map: { value: shot.texture }, depth: { value: shot.depthTexture } }, `uniform sampler2D map; uniform highp sampler2D depth; varying vec2 vUv;
    void main() {
      vec2 at = vec2(vUv.x, 1.0 - vUv.y); // rows from north to south, as the map's other textures
      vec3 c = texture2D(map, at).rgb;
      float d = texture2D(depth, at).r;
      #ifdef USE_REVERSED_DEPTH_BUFFER
        d = 1.0 - d;
      #endif
      gl_FragColor = vec4(mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)) / ${EVEN.toFixed(2)}, d == 1.0 ? 0.0 : ${(TOP - 1).toFixed(1)} - d * ${(TOP - BOTTOM - 1).toFixed(1)}); // the plain land leaves no depth: it lies at 0
    }`);
  const over = { value: null as THREE.Texture | null }, shine = pass({ map: over, sun: flat.sun, sky: flat.sky, from: u.cfSunFrom }, `uniform sampler2D map; uniform vec3 sun, sky, from; varying vec2 vUv;
    void main() {
      vec4 c = textureLod(map, vUv, 0.0);
      // the sun's shadow, over the heights
      vec2 way = from.xz / vec2(${RECT[2]}.0, ${RECT[3]}.0);
      float clear = 1.0;
      for (int i = 1; i <= 40; i++) {
        float d = ${TEXEL}.0 * float(i) * (1.0 + 0.04 * float(i));
        clear = min(clear, 1.0 - clamp((textureLod(map, vUv + way * d, 0.0).a - c.a - 0.5 - from.y * d) / 1.5, 0.0, 1.0));
      }
      gl_FragColor = vec4(c.rgb * (sun * from.y * clear + sky), c.a);
    }`);
  return {
    /** The campus has changed: draw it from above. hidden: what stays out of the picture. */
    draw(hidden: THREE.Object3D[]) {
      plain ??= map(), lit ??= map();
      shot.setSize(RECT[2] / TEXEL, RECT[3] / TEXEL);
      const off = hidden.filter((o) => o.visible), { needsUpdate } = renderer.shadowMap;
      const was = { grade: u.cfGrade.value, mist: u.cfMist.value, sun: u.cfSunK.value.clone(), sky: u.cfSkyE.value.clone(), up: u.cfBounceE.value.clone(), front: aroundU.cfFront.value };
      for (const o of off) o.visible = false;
      u.cfGrade.value = 2, u.cfMist.value = aroundU.cfFront.value = 0; // 2: lit, but without the film's curve (grade.ts)
      u.cfSunK.value.setScalar(0), u.cfSkyE.value.setScalar(Math.PI * EVEN), u.cfBounceE.value.setScalar(Math.PI * EVEN);
      renderer.shadowMap.needsUpdate = false; // its turn is the frame's
      renderer.setRenderTarget(shot);
      renderer.render(scene, camera);
      renderer.shadowMap.needsUpdate = needsUpdate;
      u.cfGrade.value = was.grade, u.cfMist.value = was.mist, aroundU.cfFront.value = was.front;
      u.cfSunK.value.copy(was.sun), u.cfSkyE.value.copy(was.sky), u.cfBounceE.value.copy(was.up);
      for (const o of off) o.visible = true;
      renderer.setRenderTarget(plain);
      pack.render(renderer);
      renderer.setRenderTarget(null);
      shot.setSize(1, 1);
      stale = true, under = [];
    },
    /** Light it as the sun stands now, if that has changed; true: it did. */
    light() {
      if (!plain || !lit || !stale || !wanted) return false;
      stale = false;
      const now = [u.cfSunFrom, flat.sun, flat.sky].flatMap((v) => v.value.toArray());
      if (ready && !shifted(under, now)) return false;
      under = now;
      over.value = plain.texture;
      renderer.setRenderTarget(lit);
      shine.render(renderer);
      renderer.setRenderTarget(null);
      light = lit.texture;
      ready = true;
      aroundU.cfFront.value = wanted;
      return true;
    },
    /** Off High: none of it, nor its memory. */
    free() {
      plain?.dispose(), lit?.dispose();
      plain = lit = undefined;
      light = none, ready = false, aroundU.cfFront.value = 0;
    },
  };
}
