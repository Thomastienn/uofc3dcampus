// The light the moving cars' lit lamps (lamps.ts) throw after dark: a soft glare on each lamp, never under a few pixels so far
// traffic still reads as strings of white and red points, and a pool of headlight on the road ahead. No real lights and no bloom:
// additive quads in two instanced meshes, both scaled by night.ts's night uniform (dark), so they fade in through dusk and cost nothing by day.
import * as THREE from "three";
import { NO_AO } from "../../../post.ts";

const MIN_PX = 2.5; // device px: smallest glare radius on screen
const NEAR = 0.6; // m the glare is drawn toward the eye, out of the car body
const BEAM = 28, SPREAD = 10, LIFT = 0.05; // m: headlight pool length past the bumper, its width at the far end, height over the road

// a camera-facing disc on the instance's origin; instance scale = glare radius (m), its +z the way the lamp faces
const glareVert = /* glsl */ `
vec4 cfC = modelViewMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
vec3 cfE = normalize(-cfC.xyz);
// a lamp shines its way: full face on, about half seen from straight above, none from behind
cfFace = smoothstep(-0.4, 0.5, dot(normalize(mat3(modelViewMatrix) * mat3(instanceMatrix) * vec3(0.0, 0.0, 1.0)), cfE));
cfC.xyz += cfE * ${NEAR.toFixed(2)};
float cfR = max(length(instanceMatrix[0].xyz), ${MIN_PX.toFixed(1)} * cfPx * -cfC.z / projectionMatrix[1][1]);
cfQ = position.xy * 2.0;
vec4 mvPosition = cfC + vec4(cfQ * cfR, 0.0, 0.0);
gl_Position = projectionMatrix * mvPosition;`;

// a hot core and a wide faint halo
const glareFrag = /* glsl */ `
float cfD = dot(cfQ, cfQ);
gl_FragColor = vec4(diffuseColor.rgb * cfNight * cfFace * (1.3 * exp(-cfD * 14.0) + 0.25 * exp(-cfD * 3.0)) * (1.0 - smoothstep(0.7, 1.0, cfD)), 1.0);`;

// cfQ: x across the pool (-0.5..0.5 of SPREAD), y along it (0 at the bumper, 1 at the far end); low beams widen from the lamps,
// peak a few metres out and fade with distance
const beamFrag = /* glsl */ `
float cfW = 0.18 + 0.82 * cfQ.y, cfX = cfQ.x * 2.0 / cfW;
float cfI = smoothstep(0.0, 0.12, cfQ.y) * pow(1.0 - cfQ.y, 1.7) * exp(-2.5 * cfX * cfX);
gl_FragColor = vec4(vec3(1.0, 0.9, 0.75) * cfNight * 0.5 * cfI, 1.0);`;

function additive(dark: { value: number }, vert: string | null, frag: string, px?: { value: number }) {
  const mat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false, toneMapped: false, blending: THREE.AdditiveBlending,
    polygonOffset: !vert, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
  mat.onBeforeCompile = (s) => {
    s.uniforms.cfNight = dark;
    if (px) s.uniforms.cfPx = px;
    const vary = "#include <common>\nvarying vec2 cfQ;" + (vert ? "\nvarying float cfFace;" : "");
    s.vertexShader = s.vertexShader.replace("#include <common>", vary + (vert ? "\nuniform float cfPx;" : ""))
      .replace(vert ? "#include <project_vertex>" : "#include <begin_vertex>", vert ?? "#include <begin_vertex>\ncfQ = position.xz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", vary + "\nuniform float cfNight;")
      .replace("#include <dithering_fragment>", frag);
  };
  return mat;
}

/** Writes m times a scale (sx, sy, sz) at (x, y, z) into instance i of a, straight: m is a car's matrix (a turn and a
 *  move), so its columns scale and only the origin needs the product. Thousands of these a frame. */
export function rigid(a: THREE.TypedArray, i: number, m: THREE.Matrix4, x: number, y: number, z: number, sx: number, sy: number, sz: number) {
  const e = m.elements, o = 16 * i;
  for (let r = 0; r < 3; r++) {
    a[o + r] = e[r] * sx, a[o + 4 + r] = e[4 + r] * sy, a[o + 8 + r] = e[8 + r] * sz;
    a[o + 12 + r] = e[r] * x + e[4 + r] * y + e[8 + r] * z + e[12 + r];
  }
  a[o + 3] = a[o + 7] = a[o + 11] = 0, a[o + 15] = 1;
}

/** Zero-scales instance i of a: not drawn. */
export const hide = (a: THREE.TypedArray, i: number) => a.fill(0, 16 * i, 16 * i + 16);

/** Glare for up to `lamps` lamps and headlight pools for `cars` cars. ground(x, z) is the road height under a point. */
export function carGlow(lamps: number, cars: number, ground: (x: number, z: number) => number, dark: { value: number }) {
  const px = { value: 1 / 500 }, size = new THREE.Vector2();
  const mesh = (geo: THREE.BufferGeometry, mat: THREE.Material, n: number) => {
    const im = new THREE.InstancedMesh(geo, mat, n);
    im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    im.instanceMatrix.array.fill(0); // none drawn till placed
    im.frustumCulled = false; // its instances move off any fixed bounds
    im.layers.set(NO_AO);
    return im;
  };
  const glare = mesh(new THREE.PlaneGeometry(1, 1), additive(dark, glareVert, glareFrag, px), lamps);
  glare.setColorAt(0, new THREE.Color()); // makes the instance colours
  glare.onBeforeRender = (r) => void (px.value = 2 / r.getDrawingBufferSize(size).y);
  const beams = mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, 0.5), additive(dark, null, beamFrag), cars);
  const group = new THREE.Group().add(beams, glare);
  const G = glare.instanceMatrix.array, C = glare.instanceColor!.array, B = beams.instanceMatrix.array;
  return {
    group,
    /** Glare i at (x, y, z) in the car's frame (matrix m), radius rad m, facing +z (face 1) or -z (-1), colour c times k; k 0: unlit. */
    glare(i: number, m: THREE.Matrix4, x: number, y: number, z: number, rad: number, face: number, c: THREE.Color, k: number) {
      if (!k) return void hide(G, i);
      rigid(G, i, m, x, y, z, rad, rad, face * rad);
      (C[3 * i] = c.r * k), (C[3 * i + 1] = c.g * k), (C[3 * i + 2] = c.b * k);
    },
    /** Hides car slot's glares (its lamps' 4) and pool. */
    off(slot: number) {
      for (let i = 4 * slot; i < 4 * slot + 4; i++) hide(G, i);
      hide(B, slot);
    },
    /** Car slot's headlight pool from its bumper z in its frame (matrix m), pitched to the road ahead, however the car itself is; off: none. */
    beam(slot: number, m: THREE.Matrix4, z: number, on: boolean) {
      if (!on) return void hide(B, slot);
      const e = m.elements, d = z + BEAM / 2, p = Math.atan2(ground(e[12] + e[8] * d, e[14] + e[10] * d) - e[13], d) - Math.asin(Math.max(-1, Math.min(1, e[9])));
      const cs = Math.cos(p), sn = Math.sin(p), o = 16 * slot;
      // m times: up LIFT and out z, pitched up by p about x, scaled SPREAD x 1 x BEAM
      for (let r = 0; r < 3; r++) {
        B[o + r] = e[r] * SPREAD;
        B[o + 4 + r] = e[4 + r] * cs - e[8 + r] * sn;
        B[o + 8 + r] = (e[4 + r] * sn + e[8 + r] * cs) * BEAM;
        B[o + 12 + r] = e[4 + r] * LIFT + e[8 + r] * z + e[12 + r];
      }
      (B[o + 3] = B[o + 7] = B[o + 11] = 0), (B[o + 15] = 1);
    },
    done() {
      group.visible = dark.value > 0;
      glare.instanceMatrix.needsUpdate = beams.instanceMatrix.needsUpdate = glare.instanceColor!.needsUpdate = true;
    },
  };
}
