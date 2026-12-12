// The city as a guest on somebody's renderer: loads the prepared files, then draws one frame at a time for the camera it is given.
// main.js shows it on its own page, the app (viewer/src/ultra.ts) draws it in its own canvas. z is up, x east, y north.
import * as THREE from "three";
import * as load from "./load.js";
import * as S from "./surface.glsl.js";
import { makeShadows } from "./shadow.js";
import { makeTrees } from "./trees.js";
import { makeCars } from "./cars.js";
import { makeGrass } from "./grass.js";
import { makePost } from "./post.js";
import { appMatrix, groundAt } from "./orbit.js";
import { loadModels } from "./models.js";

/** Why this GPU or browser cannot draw the city, or null. */
export function lacks(renderer) {
  const gl = renderer.getContext(), units = gl.getParameter(gl.MAX_TEXTURE_IMAGE_UNITS);
  for (const e of ["EXT_texture_compression_bptc", "EXT_clip_control", "EXT_color_buffer_float", "OES_texture_float_linear"]) if (!gl.getExtension(e)) return `This GPU or browser has no ${e}.`;
  return units < 20 ? `Needs 20 texture units, this GPU offers ${units}.` : null;
}

const halton = (i, b) => {
  let f = 1, r = 0;
  for (; i > 0; i = Math.floor(i / b)) r += (f /= b) * (i % b);
  return r;
};

/** base: where the files are. progress(share, file): called while loading. models: metres round the campus middle in which the app's own buildings replace the measured ones, 0 for none. lite: ground
 *  photos at half sharpness, a quarter of the size. draco: the app's decoder files. Files load one at a time to keep RAM low. */
export async function makeCity(renderer, { base = "data/", progress = () => {}, ...o } = {}) {
  load.from.base = base;
  const told = setInterval(() => progress(Math.min(1, load.stats.bytes / load.TOTAL), load.stats.label), 200);
  try {
    return await build(renderer, o);
  } finally {
    clearInterval(told);
  }
}

async function build(renderer, { models = 0, lite = false, draco }) {
  const photo = await load.json("photo.json"), L = await load.json("light.json");
  const sun = new THREE.Vector3(...L.sun).normalize();
  const val = (value) => ({ value });
  const vol = (v) => val(new THREE.Vector4(v.off, v.half, v.nl, v.gi));
  const U = { uCam: val(new THREE.Vector3()), uFrame: val(0), uInv: val(new THREE.Matrix4()), SUN: val(sun), SUNE: val(new THREE.Vector3(...L.sunE)), SKYE: val(new THREE.Vector3(...L.sky)), uVI: vol(L.inner), uVO: vol(L.outer) };
  for (const [k, n] of [["tCore", "core"], ["tSharp", "sharp"], ["tMid", "mid"], ["tFar", "far"]]) U[k] = val(await load.bc7(renderer, n, photo[n], { skip: lite ? 1 : 0 }));
  const mats = ["concrete", "brick", "gravel", "stucco"];
  U.tDif = val(await load.bc7Array(renderer, mats.map((m) => `${m}_diff`), mats.map((m) => photo[`${m}_diff`]), true));
  U.tNor = val(await load.bc7Array(renderer, mats.map((m) => `${m}_nor`), mats.map((m) => photo[`${m}_nor`]), false));
  U.tFlatS = val(await load.map2d("flat_sharp.rgba", 6800, true));
  U.tFlatM = val(await load.map2d("flat_mid.rgba", 4466, true));
  for (const [z, v, k] of [["inner", L.inner, "I"], ["outer", L.outer, "O"]]) {
    U[`tSky${k}`] = val(await load.map3d(`sky_${z}.rgba`, v.n, v.n, v.nl));
    U[`tGi${k}`] = val(await load.map3d(`gi_${z}.rgba`, v.n, v.n, v.nl));
    U[`tH${k}`] = val(await load.map2d(`height_${z}.rg16f`, v.hn));
    U[`tW${k}`] = val(await load.map2d(`wall_${z}.rgba`, v.wn));
  }
  U.tGroundZ = val(await load.map2d("terr_inner.rg16f", 1000));
  U.tSky = val(await load.sky(renderer));
  const lut = await load.map3d("lut.rgba16f", 64, 64, 64);

  const scene = new THREE.Scene(), casters = new THREE.Scene();
  const raw = (vertexShader, fragmentShader, o = {}) => new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader, fragmentShader, uniforms: U, side: THREE.DoubleSide, ...o });
  const ground = raw(S.VERT, S.GROUND, { defines: { GROUND: 1 } }), building = raw(S.VERT, S.BUILDING), depth = raw(S.DEPTH_VERT, S.DEPTH_FRAG);
  const casterScenes = [casters];
  const shadows = makeShadows(renderer, U, sun, casterScenes);
  const lo = new THREE.Vector3(0, 0, 1e9), hi = new THREE.Vector3(0, 0, -1e9);
  const heights = new Uint16Array(await load.bytes("terr_inner.rg16f"));
  const app = models ? await loadModels(models, groundAt(heights), U, raw, draco) : null;
  await load.tiles((group, g) => {
    const o = new THREE.Mesh(g, group === "ground" || group === "far" ? ground : building);
    scene.add(o);
    if (group !== "far") {
      const c = new THREE.Mesh(g, depth);
      c.matrixAutoUpdate = false;
      c.userData.of = o;
      casters.add(c);
    }
    return o;
  }, app?.inside);
  for (const c of casters.children.filter((c) => c.userData.of)) {
    c.matrix.copy(c.userData.of.matrix);
    lo.z = Math.min(lo.z, c.matrix.elements[14]);
    hi.z = Math.max(hi.z, c.matrix.elements[14] + c.matrix.elements[10]);
  }
  for (const o of app?.meshes ?? []) {
    scene.add(o);
    casters.add(new THREE.Mesh(o.geometry, depth));
  }
  const f32 = async (n) => new Float32Array(await load.bytes(n));
  const trees = makeTrees(renderer, await f32("trees.bin"), U, sun);
  casterScenes.push(trees.shadow);
  const lowCasters = [casters, trees.leafShadow];
  scene.add(lamps(await f32("lamps.bin"), building));
  const cars = makeCars(await f32("cars.bin"), raw);
  scene.add(cars.body);
  casters.add(cars.shade);
  const grass = makeGrass(U);
  scene.add(grass);
  const dome = new THREE.Mesh(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)), raw(S.SKY_VERT, S.SKY_FRAG, { depthWrite: false }));
  dome.frustumCulled = false;
  dome.renderOrder = 9; // last: only where nothing else was drawn

  const guest = (f) => (...a) => { // the host clears and draws as before once f is done
    const auto = renderer.autoClear, to = renderer.getRenderTarget();
    renderer.autoClear = false;
    try {
      return f(...a);
    } finally {
      renderer.autoClear = auto;
      renderer.setRenderTarget(to);
    }
  };
  // ---- shadows that never change
  guest(() => {
    shadows.draw("A", new THREE.Vector3(-1710, -1710, lo.z), new THREE.Vector3(1710, 1710, hi.z), 1500);
    shadows.draw("B", new THREE.Vector3(-6700, -6700, lo.z), new THREE.Vector3(6700, 6700, hi.z));
  })();
  const post = makePost(renderer, U, lut);
  scene.add(dome);
  const eye = Object.assign(new THREE.PerspectiveCamera(), { _reversedDepth: true });
  for (const s of [scene, trees.scene, trees.leafShadow]) await renderer.compileAsync(s, eye);

  const PV = new THREE.Matrix4(), prev = new THREE.Matrix4(), back = new THREE.Matrix4(), jit = new THREE.Vector2();
  const nearLo = new THREE.Vector3(), nearHi = new THREE.Vector3(), dir = new THREE.Vector3(), nearAt = new THREE.Vector3(1e9, 0, 0);
  let frame = 0;
  /** Draws the city to the canvas. camera: up-to-date world, view and (unshifted, reversed depth) projection matrices and position,
   *  in the city's metres. mark(stage) is told when each stage starts, mark(null) at the end. */
  const draw = guest((camera, mark = () => {}) => {
    const size = renderer.getDrawingBufferSize(new THREE.Vector2()), e = camera.matrixWorld.elements;
    post.size(size.x, size.y);
    U.uCam.value.copy(camera.position);
    PV.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    const resting = PV.equals(prev);
    U.uInv.value.copy(PV).invert();
    back.multiplyMatrices(prev, U.uInv.value);
    prev.copy(PV);
    trees.update(camera);
    grass.visible = camera.position.z < 70;

    mark("shadow");
    dir.set(-e[8], -e[9], 0).normalize().multiplyScalar(110).add(camera.position);
    dir.set(Math.round(dir.x / 40) * 40, Math.round(dir.y / 40) * 40, Math.round(camera.position.z / 60) * 60);
    if (!dir.equals(nearAt)) {
      nearAt.copy(dir);
      const low = camera.position.z < 160;
      if (low) trees.castNear(nearAt);
      shadows.draw("C", nearLo.set(dir.x - 170, dir.y - 170, dir.z - 190), nearHi.set(dir.x + 170, dir.y + 170, dir.z + 90), 700, low ? lowCasters : casterScenes);
    }

    const i = (frame % 1024) + 1, p = camera.projectionMatrix.elements, [x, y] = [p[8], p[9]];
    jit.set(((halton(i, 2) - 0.5) * 2) / size.x, ((halton(i, 3) - 0.5) * 2) / size.y);
    p[8] -= jit.x;
    p[9] -= jit.y;
    U.uFrame.value = frame++ % 4096;

    mark("city");
    renderer.setRenderTarget(post.main);
    renderer.clear();
    renderer.render(scene, camera);
    mark("trees");
    renderer.render(trees.scene, camera);
    post.run(camera, back, jit, resting, mark);
    mark(null);
    [p[8], p[9]] = [x, y];
  });
  /** samples: frames averaged since the camera stopped. fromApp: matrix (by columns) from the app's metres to this city's. */
  return { app, U, scene, trees, post, heights, draw, fromApp: app && appMatrix(app.height), get samples() { return post.still.n; } };
}

/** Street lamps as plain metal boxes in the building vertex layout. */
function lamps(at, material) {
  const P = [], N = [], C = [], I = [];
  for (let i = 0; i < at.length; i += 3)
    for (const b of [[-0.07, -0.07, 0, 0.07, 0.07, 8], [-0.07, -0.06, 7.9, 1.8, 0.06, 8.02], [1.3, -0.16, 7.82, 2, 0.16, 7.95]])
      for (let a = 0; a < 3; a++)
        for (const s of [0, 1]) {
          const o = P.length / 3, u = (a + 1) % 3, v = (a + 2) % 3;
          for (const [e, f] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
            const p = [0, 0, 0], n = [0, 0, 0, 4 / 127];
            p[a] = b[a + 3 * s];
            p[u] = b[u + 3 * e];
            p[v] = b[v + 3 * f];
            n[a] = s * 2 - 1;
            P.push(p[0] + at[i], p[1] + at[i + 1], p[2] + at[i + 2]);
            N.push(...n);
            C.push(0.5, 0.51, 0.52, 0.5);
          }
          I.push(o, o + 1, o + 2, o, o + 2, o + 3);
        }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 4));
  g.setAttribute("color", new THREE.Float32BufferAttribute(C, 4));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2));
  g.setAttribute("aUv", new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 4), 4));
  g.setIndex(I);
  return new THREE.Mesh(g, material);
}
