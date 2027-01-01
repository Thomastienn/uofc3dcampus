// The shade moving vehicles cast, High only: they are in no shadow map (it is redrawn too seldom), so each gets one patch laid on the
// ground that takes the light its body blocks: the sky's round and under it, and the sun's away from the sun, where the ground has sun.
import * as THREE from "three";
import { NO_AO } from "../../post.ts";
import type { Stage } from "../../stage.ts";
import { film } from "../light/film.ts";
import { u as grade } from "../light/grade.ts";
import { REACH, reachOf, type Shape } from "./shape.ts";

const SIDE = 4; // heights each way across a patch
const NEAR = 150, FAR = 900; // m from the eye: a patch follows the ground between its corners too; none is drawn
const FLOATS = 16 + SIDE * SIDE;

const vert = /* glsl */ `
  vec2 cfP = mix(aRect.xz, aRect.yw, position.xz);
  mat4 cfH = aHeight;
  vec3 transformed = vec3(aAt.x + cfP.x * aAt.w + cfP.y * aAt.z, cfH[int(position.z * 3.0 + 0.5)][int(position.x * 3.0 + 0.5)], aAt.y - cfP.x * aAt.z + cfP.y * aAt.w);
  vP = cfP;
  vBody = aBody;
  vEnds = aEnds;
  vRun = vec2(cfRun.x * aAt.w - cfRun.y * aAt.z, cfRun.x * aAt.z + cfRun.y * aAt.w);`;
const frag = /* glsl */ `
  float cfMid = 0.5 * (vEnds.x + vEnds.y), cfHalf = 0.5 * (vEnds.y - vEnds.x);
  // the sun's: the body's box and the cabin's, each swept along the ground by its height
  float cfHit = 1.0 - smoothstep(-0.12, 0.2, min(cfSwept(vP - vec2(0.0, cfMid), vec2(vBody.x, cfHalf), vRun * vBody.y),
    cfSwept(vP - vec2(0.0, 0.5 * (vEnds.z + vEnds.w)) - vRun * vBody.y, vec2(vBody.x * 0.85, 0.5 * (vEnds.w - vEnds.z)), vRun * (vBody.z - vBody.y))));
  // the sky's: deepest under the body, and close to it outside, where wheels and sills stand in the light too
  vec2 q = abs(vP - vec2(0.0, cfMid)) - vec2(vBody.x, cfHalf) + 0.3;
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.3, near = 0.2 + 0.4 * vBody.y;
  float cfHid = d > 0.0 ? 0.8 * (1.0 - d / sqrt(d * d + near * near)) * smoothstep(${REACH.toFixed(1)}, 0.5, d) : mix(0.8, 0.97, smoothstep(0.0, -0.3, d));
  float sun = getShadowMask();
  vec3 was = cfFilm(0.1 * (cfSun * sun + cfSky)), now = cfFilm(0.1 * (cfSun * sun * (1.0 - cfHit) * (1.0 - 0.5 * cfHid) + cfSky * (1.0 - cfHid)));
  vec3 left = pow(clamp(now / max(was, 1e-4), 0.0, 1.0), vec3(1.0 / 2.2)); // the picture it multiplies is sRGB already
  left = mix(left, vec3(1.0), smoothstep(${(0.6 * FAR).toFixed(1)}, ${FAR.toFixed(1)}, vAway));
  gl_FragColor = vec4(left, left.g < 0.95 ? 0.004 : 0.0);`; // alpha: the mark of what moves and has no depth (frame/over.ts), for those that drive

/** Shades for up to n vehicles in one draw. ground(x, z): the height they stand on; sunny: with the sun's shade, for those in no shadow map. */
export function shades(st: Stage, n: number, ground: (x: number, z: number) => number, sunny = true) {
  const geo = new THREE.InstancedBufferGeometry(), grid = new THREE.PlaneGeometry(1, 1, SIDE - 1, SIDE - 1).rotateX(-Math.PI / 2).translate(0.5, 0, 0.5);
  geo.setIndex(grid.index).setAttribute("position", grid.getAttribute("position")).setAttribute("normal", grid.getAttribute("normal"));
  const buf = new THREE.InstancedInterleavedBuffer(new Float32Array(FLOATS * n), FLOATS).setUsage(THREE.DynamicDrawUsage), a = buf.array;
  [["aAt", 4, 0], ["aRect", 4, 4], ["aBody", 4, 8], ["aEnds", 4, 12], ["aHeight", 16, 16]].forEach(([name, size, at]) => geo.setAttribute(name as string, new THREE.InterleavedBufferAttribute(buf, size as number, at as number)));
  geo.instanceCount = 0;
  const u = { cfRun: { value: new THREE.Vector2() }, cfSun: { value: new THREE.Vector3() }, cfSky: grade.cfSkyE };
  // three's ShadowMaterial for its shadow mask: no sun is taken where a building took it
  const mat = new THREE.ShadowMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6,
    blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: sunny ? THREE.OneMinusSrcAlphaFactor : THREE.OneFactor });
  const both = "varying vec2 vP, vRun;\nvarying vec4 vBody, vEnds;\nvarying float vAway;\n";
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, u);
    s.vertexShader = `attribute vec4 aAt, aRect, aBody, aEnds;\nattribute mat4 aHeight;\nuniform vec2 cfRun;\n${both}${s.vertexShader}`
      .replace("#include <begin_vertex>", vert).replace("#include <fog_vertex>", "vAway = -mvPosition.z;");
    s.fragmentShader = `uniform vec3 cfSun, cfSky;\n${both}${film.glsl}
/** m from p to a box of half size b round the origin swept by v; negative inside. */
float cfSwept(vec2 p, vec2 b, vec2 v) {
  vec2 e = max(p - b - max(v, 0.0), -p - b + min(v, 0.0));
  float l = max(length(v), 1e-4);
  return max(max(e.x, e.y), (abs(p.x * v.y - p.y * v.x) - b.x * abs(v.y) - b.y * abs(v.x)) / l);
}
${s.fragmentShader}`.replace(/gl_FragColor = [^;]+;/, frag).replace("#include <colorspace_fragment>", "");
  };
  const mesh = new THREE.Mesh(geo, mat), { sun } = st, to = new THREE.Vector3();
  mesh.name = "vehicleShade";
  mesh.frustumCulled = false; // its patches move off any fixed bounds
  mesh.receiveShadow = true;
  mesh.renderOrder = -1; // under the headlight pools (cars/glow.ts), which add light on top
  mesh.layers.set(NO_AO);
  const run = u.cfRun.value;
  return {
    mesh,
    /** Before a frame's vehicles; false: none are shown at this level. */
    begin() {
      const g = st.graphics();
      mesh.visible = g.lighting && !g.ultra;
      geo.instanceCount = 0;
      to.copy(sun.position).sub(sun.target.position).normalize();
      run.set(-to.x, -to.z).multiplyScalar(sunny ? 1 / Math.max(to.y, 0.1) : 0);
      u.cfSun.value.set(sun.color.r, sun.color.g, sun.color.b).multiplyScalar(sun.intensity * to.y).multiply(grade.cfSunK.value);
      return mesh.visible;
    },
    /** One standing at x, z, heading dx, dz (a unit vector). */
    add(s: Shape, x: number, z: number, dx: number, dz: number) {
      const away = Math.hypot(x - st.camera.position.x, z - st.camera.position.z);
      if (!mesh.visible || geo.instanceCount >= n || away > FAR) return;
      const o = FLOATS * geo.instanceCount++, [x0, x1, z0, z1] = reachOf(s, run.x * dz - run.y * dx, run.x * dx + run.y * dz);
      a.set([x, z, dx, dz, x0, x1, z0, z1, s.half, s.low, s.high, 0, s.z0, s.z1, s.c0, s.c1], o);
      const near = away < NEAR, step = near ? 1 : SIDE - 1, h = o + 16;
      for (let j = 0; j < SIDE; j += step) for (let i = 0; i < SIDE; i += step) {
        const p = x0 + ((x1 - x0) * i) / (SIDE - 1), q = z0 + ((z1 - z0) * j) / (SIDE - 1);
        a[h + SIDE * j + i] = ground(x + p * dz + q * dx, z - p * dx + q * dz);
      }
      if (near) return;
      const e = SIDE - 1, k = SIDE * e;
      for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) {
        const f = i / e, t = j / e;
        a[h + SIDE * j + i] = (a[h] * (1 - f) + a[h + e] * f) * (1 - t) + (a[h + k] * (1 - f) + a[h + k + e] * f) * t;
      }
    },
    done() {
      buf.clearUpdateRanges();
      buf.addUpdateRange(0, FLOATS * geo.instanceCount);
      buf.needsUpdate = geo.instanceCount > 0;
    },
  };
}
