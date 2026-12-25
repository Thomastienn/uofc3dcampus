// The night sky over campus at the date shown, over the dome (../light/skyDome.ts): the stars of data/stars.json, the moon with its
// phase and the planets, all in one draw of points. Loaded when it first gets dark; hidden by day, costing nothing.
import * as THREE from "three";
import type { Stage } from "../../stage";
import { liveWeather } from "../hooks";
import { CLOUD } from "../light/skyDome";
import { MOON } from "../light/palette";
import { setSky, type Figure } from "./above";
import { moonAt, PLANET_COUNT, planetsAt, equatorial, starTurn } from "./places";

/** Cloud that hides the sky: 7 of 8 parts, as weather reports call overcast. */
const OVERCAST = 0.87;
/** The moon is drawn this many times its true width (half a degree), else its phase is a few pixels. */
const MOON_SCALE = 3;
const MOON_MAG = -12;

const vertexShader = /* glsl */ `
#include <common>
uniform sampler2D sky;
uniform mat4 turn;
uniform vec3 moon, sun; // directions in the scene
uniform float lit, dark, high; // moon's lit share, how dark it is, the picture's height in pixels
attribute vec2 look; // magnitude, B-V
varying vec4 vColour;
varying vec3 vMoon; // toward its lit side on screen, and the cosine of its phase angle; 0 for a star
${CLOUD}
void main() {
  vec3 d = mat3(turn) * position;
  gl_Position = projectionMatrix * vec4(mat3(viewMatrix) * d, 1.0);
  float clear = 1.0 - cloudAt(textureLod(sky, equirectUv(d), 0.0).rgb, d.y);
  if (look.x < ${MOON_MAG + 1}.0) {
    vec4 s = projectionMatrix * vec4(mat3(viewMatrix) * (d + 0.01 * sun), 1.0);
    vec2 to = (s.xy / s.w - gl_Position.xy / gl_Position.w) * vec2(projectionMatrix[1][1] / projectionMatrix[0][0], 1.0);
    vMoon = vec3(normalize(to + 1e-9), 2.0 * lit - 1.0);
    vColour = vec4(1.0, 0.96, 0.87, min(dark * 3.0, 1.0) * smoothstep(0.03, 0.09, d.y) * (0.25 + 0.75 * clear));
    gl_PointSize = max(${(2 * Math.tan(0.26 * MOON_SCALE * Math.PI / 180) / 2).toFixed(4)} * projectionMatrix[1][1] * high, 6.0);
  } else {
    float px = max(high / 850.0, 1.0), over = max(5.0 - look.x, 0.0);
    vMoon = vec3(0.0);
    vec3 c = look.y < 0.4 ? mix(vec3(0.7, 0.8, 1.0), vec3(1.0), (look.y + 0.3) / 0.7) : mix(vec3(1.0), vec3(1.0, 0.68, 0.4), clamp((look.y - 0.4) / 1.4, 0.0, 1.0));
    // the brighter ones come out first at dusk; none in the horizon's haze, nor over the moon; the brightest shine through
    // the painted clouds, as the moon does
    float a = clamp(0.25 + 0.2 * over, 0.0, 1.0) * clamp(mix(-5.0, 6.0, dark) - look.x, 0.0, 1.0) * smoothstep(0.05, 0.25, d.y) * max(clear, 0.5 * step(look.x, 2.0));
    vColour = vec4(c, dot(d, moon) > ${Math.cos(0.26 * MOON_SCALE * Math.PI / 180).toFixed(6)} ? 0.0 : a);
    gl_PointSize = px * (1.8 + 0.35 * pow(over, 1.35));
  }
  if (vColour.a <= 0.0) gl_PointSize = 0.0;
  // at the far plane, as the dome
  #ifdef USE_REVERSED_DEPTH_BUFFER
    gl_Position.z = 0.0;
  #else
    gl_Position.z = gl_Position.w;
  #endif
}`;

const fragmentShader = /* glsl */ `
varying vec4 vColour;
varying vec3 vMoon;
void main() {
  vec2 p = vec2(gl_PointCoord.x, 1.0 - gl_PointCoord.y) * 2.0 - 1.0;
  float r = length(p), a = smoothstep(1.0, 0.25, r);
  if (vMoon != vec3(0.0)) {
    float u = dot(p, vMoon.xy), edge = fwidth(r);
    float day = smoothstep(-0.1, 0.1, u + vMoon.z * sqrt(max(1.0 - r * r + u * u, 0.0)));
    a = smoothstep(1.0, 1.0 - 2.0 * edge, r) * mix(0.05, 1.0, day); // the dark side in earthshine
  }
  gl_FragColor = vec4(vColour.rgb * vColour.a * a, 1.0);
  #include <colorspace_fragment>
}`;

/** Shows the sky of `date`, 0 (hidden) to 1 `dark`. Gives where the night's light comes from: the moon's bearing while it is up. */
export type NightSky = (date: Date, dark: number) => THREE.Vector3 | null;

export async function nightSky(st: Stage, dome: THREE.Mesh): Promise<NightSky> {
  const r = await fetch("/stars.json");
  if (!r.ok) throw new Error(`stars.json: ${r.status}`);
  const { stars, figures } = await r.json() as { stars: number[]; figures: Figure[] };
  const first = 1 + PLANET_COUNT, n = first + stars.length / 4; // the moon, the planets, the stars
  const at = new THREE.BufferAttribute(new Float32Array(n * 3), 3), look = new THREE.BufferAttribute(new Float32Array(n * 2), 2);
  for (let i = first; i < n; i++) {
    const [ra, dec, mag, bv] = stars.slice((i - first) * 4).map((v) => v / 100);
    at.setXYZ(i, ...equatorial(ra, dec).toArray());
    look.setXY(i, mag, bv);
  }
  const u = {
    sky: { value: st.clouds }, turn: { value: new THREE.Matrix4() }, moon: { value: new THREE.Vector3() }, sun: { value: new THREE.Vector3() },
    lit: { value: 0 }, dark: { value: 0 }, high: { value: 1 },
  };
  const mat = new THREE.ShaderMaterial({ uniforms: u, vertexShader, fragmentShader, depthWrite: false, toneMapped: false,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor }); // light added
  const points = new THREE.Points(new THREE.BufferGeometry().setAttribute("position", at).setAttribute("look", look), mat);
  points.frustumCulled = false;
  points.renderOrder = dome.renderOrder + 1; // opaque in three's lists, so windows and labels still go over it
  const size = new THREE.Vector2();
  points.onBeforeRender = (renderer) => void (u.high.value = renderer.getDrawingBufferSize(size).y);
  dome.add(points); // shown and hidden with it

  return (date, dark) => {
    const shown = dark > 0 && (liveWeather()?.cloud ?? 0) < OVERCAST;
    points.visible = shown;
    if (!shown) return setSky(null), null;
    const turn = starTurn(date), back = turn.clone().transpose(), moon = moonAt(date), planets = planetsAt(date);
    at.setXYZ(0, ...moon.at.clone().applyMatrix4(back).toArray());
    look.setXY(0, MOON_MAG, 0);
    planets.forEach((p, i) => (at.setXYZ(i + 1, ...p.at.toArray()), look.setXY(i + 1, p.mag, p.bv)));
    at.needsUpdate = look.needsUpdate = true;
    u.turn.value.copy(turn);
    u.moon.value.copy(moon.at);
    u.sun.value.copy(moon.sun);
    u.lit.value = moon.lit;
    u.dark.value = dark;
    setSky(dark < 1 ? null : { turn, moon, planets, figures }); // no name before the faint ones are out
    if (moon.at.y <= 0) return null;
    return new THREE.Vector3(moon.at.x, 0, moon.at.z).setLength(Math.hypot(MOON.x, MOON.z)).setY(MOON.y);
  };
}
