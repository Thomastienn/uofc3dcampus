// Grass blades round the eye when it is near the ground, on Low and Medium (the lit ground of High has nature/blades/): one fixed grid of
// tufts that wraps round as the eye moves. They stand on the map's soft fills, found by drawing those from above, and take the lawn's own colour, season, light and
// litter (nature/grass.ts), as their material is the ground's.
import * as THREE from "three";
import { litGround } from "../lighting/look";
import { MAP_KINDS } from "../map/ground/osmGround";
import { mats } from "../mesh";
import { NO_AO } from "../post";
import type { Level } from "../quality";
import type { Stage } from "../stage";
import { lookDate, patch, snowCover } from "./hooks";
import { GROUND_GLSL } from "./nature/kinds";

/** Tufts a side and m between them, per level; BLADES one-triangle blades each. */
const GRID: Record<Level, [number, number]> = { high: [210, 0.24], medium: [130, 0.3], low: [84, 0.34], verylow: [0, 1] };
const BLADES = 5;
/** m above the ground past which none are drawn; m the eye moves before the fills are drawn again; the drawing's half-size, m, and texels. */
const LOW = 9, STEP = 6, HALF = 34, SIZE = 384;
/** Only the map's fills are on this layer too, for the camera that looks down on them. */
const FILLS = 6;

/** The fills from above: r 1 on soft ground, g its world y. The hills have no vertex colours, so black there: soft too. */
const mask = new THREE.ShaderMaterial({
  side: THREE.DoubleSide, vertexColors: true, toneMapped: false,
  vertexShader: "varying vec3 vC; varying float vY; void main() { vC = color; vec4 w = modelMatrix * vec4(position, 1.0); vY = w.y; gl_Position = projectionMatrix * viewMatrix * w; }",
  fragmentShader: `varying vec3 vC; varying float vY; ${GROUND_GLSL} void main() { gl_FragColor = vec4(max(lifeIsSoft(vC) * (1.0 - lifeIsTurf(vC)), step(dot(vC, vec3(1.0)), 0.001)), vY, 0.0, 1.0); }`,
});
mask.defaultAttributeValues.color = [0, 0, 0];

function tufts([side, cell]: [number, number]) {
  const g = new THREE.InstancedBufferGeometry(), P: number[] = [], at = new Float32Array(side * side * 2);
  for (let b = 0; b < BLADES; b++) {
    const a = b * 2.4, x = Math.cos(a) * cell * 0.45 * ((b % 3) / 2), z = Math.sin(a) * cell * 0.45 * ((b % 3) / 2), h = 0.7 + 0.3 * ((b * 0.618) % 1);
    for (const [w, y] of [[-1, 0], [1, 0], [0, h]]) P.push(x, y, z, Math.cos(a) * w, Math.sin(a) * w, a);
  }
  const buf = new THREE.InterleavedBuffer(new Float32Array(P), 6);
  for (let i = 0; i < side * side; i++) (at[2 * i] = i % side), (at[2 * i + 1] = Math.floor(i / side));
  g.setAttribute("position", new THREE.InterleavedBufferAttribute(buf, 3, 0)); // y: share of the blade's height
  g.setAttribute("aside", new THREE.InterleavedBufferAttribute(buf, 3, 3)); // across the blade, and the way it leans
  g.setAttribute("cell", new THREE.InstancedBufferAttribute(at, 2));
  g.instanceCount = side * side;
  return g;
}

export function blades(st: Stage) {
  const u = { eye: { value: new THREE.Vector3() }, grid: { value: new THREE.Vector2(1, 1) }, box: { value: new THREE.Vector3() }, fills: { value: null as THREE.Texture | null }, t: { value: 0 } };
  const mat = litGround({ color: MAP_KINDS.grass.color, side: THREE.DoubleSide });
  patch(mat, "blades", (s) => {
    for (const [k, v] of Object.entries(u)) s.uniforms[`bl_${k}`] = v;
    s.vertexShader = s.vertexShader
      .replace("#include <common>", `#include <common>
        attribute vec3 aside; attribute vec2 cell;
        uniform vec3 bl_eye, bl_box; uniform vec2 bl_grid; uniform sampler2D bl_fills; uniform float bl_t;
        varying float vBlade;
        vec3 blHash(vec2 p) { vec3 q = fract(p.xyx * vec3(0.1031, 0.103, 0.0973)); q += dot(q, q.yxz + 33.33); return fract((q.xxy + q.yxx) * q.zyx); }`)
      .replace("#include <beginnormal_vertex>", "vec3 objectNormal = vec3(0.0, 1.0, 0.0);")
      .replace("#include <begin_vertex>", `
        // the tuft's cell in the world: the same one stays in the same place as the grid wraps round the eye
        vec2 c0 = floor(bl_eye.xz / bl_grid.y) - 0.5 * bl_grid.x, c = c0 + mod(cell - c0, bl_grid.x);
        vec3 h1 = blHash(mod(c, 1024.0)), h2 = blHash(mod(c, 1024.0) + 57.0);
        vec2 g = (c + h1.xy) * bl_grid.y, uv = (g - bl_box.xy) / (2.0 * bl_box.z) + 0.5;
        vec2 fill = textureLod(bl_fills, vec2(uv.x, 1.0 - uv.y), 0.0).rg;
        float d = distance(g, bl_eye.xz), reach = 0.5 * bl_grid.x * bl_grid.y;
        // mown short, in longer and shorter clumps with ragged edges, thinning out toward the edge
        float tall = step(0.5, fill.r) * step(h1.z, 1.3 * (1.0 - smoothstep(0.35, 0.98, d / reach)));
        tall *= (0.07 + 0.1 * h2.x * h2.x) * (0.45 + 0.6 * blHash(floor((g + 1.6 * h2.yz) / 1.9)).x);
        float turn = 6.2832 * h2.y, cs = cos(turn), sn = sin(turn), y = position.y;
        mat2 R = mat2(cs, sn, -sn, cs);
        vec2 lean = R * vec2(cos(aside.z), sin(aside.z)) * 0.55 + (h2.zx - 0.5) * 0.6 + vec2(0.92, 0.39) * 0.12 * sin(bl_t * 1.7 + g.x * 0.8 + g.y * 0.5);
        // wider with distance, so far blades do not break into sparkle
        vec3 transformed = vec3(g.x, fill.g, g.y) + vec3(R * position.xz + R * aside.xy * 0.0055 * max(1.0, 0.3 * d) + lean * tall * y * y, tall * y - 0.004).xzy;
        if (tall <= 0.0) transformed = vec3(0.0, -1e4, 0.0);
        vBlade = y;`);
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vBlade;")
      .replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\nnormal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);") // up on both sides: lit as the lawn is
      .replace("#include <lights_lambert_fragment>", "diffuseColor.rgb *= mix(0.45, 1.9, vBlade);\n#include <lights_lambert_fragment>");
  });
  const mesh = new THREE.Mesh<THREE.BufferGeometry>(new THREE.BufferGeometry(), mat);
  mesh.name = "blades";
  mesh.frustumCulled = false; // the shader places them
  mesh.receiveShadow = true;
  mesh.visible = false;
  mesh.layers.set(NO_AO);
  st.ground.add(mesh);

  const rt = new THREE.WebGLRenderTarget(SIZE, SIZE, { type: THREE.HalfFloatType, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  u.fills.value = rt.texture;
  const down = new THREE.OrthographicCamera(-HALF, HALF, HALF, -HALF, 1, 400);
  down.layers.set(FILLS);
  down.up.set(0, 0, -1);
  let loaded = 0; // the ground's parts when it was last drawn: buildings bring theirs as they load
  /** Draw the fills under x, z. */
  function survey(x: number, y: number, z: number) {
    const { renderer: r, scene } = st, was = { target: r.getRenderTarget(), bg: scene.background, over: scene.overrideMaterial, shadow: r.shadowMap.enabled };
    st.ground.traverse((o) => {
      if ((o instanceof THREE.Mesh && o.material === mats.ground) || o.name === "hills") o.layers.enable(FILLS);
    });
    loaded = st.ground.children.length;
    down.position.set(x, y + 200, z);
    down.lookAt(x, y, z);
    down.updateMatrixWorld();
    scene.background = null;
    scene.overrideMaterial = mask;
    r.shadowMap.enabled = false;
    r.setRenderTarget(rt);
    r.clear();
    r.render(scene, down);
    r.setRenderTarget(was.target);
    (scene.background = was.bg), (scene.overrideMaterial = was.over), (r.shadowMap.enabled = was.shadow);
    u.box.value.set(x, z, HALF);
  }

  let level: Level | undefined;
  st.animate((t) => {
    const { x, y, z } = st.camera.position, g = st.graphics(), gy = st.y(x, z);
    mesh.visible = g.scenery && !g.ultra && !g.lighting && y - gy < LOW && snowCover(lookDate()) < 0.2;
    if (!mesh.visible) return;
    if (level !== g.detail) {
      level = g.detail;
      mesh.geometry.dispose();
      mesh.geometry = tufts(GRID[level]);
      u.grid.value.set(...GRID[level]);
      u.box.value.z = 0;
    }
    if (!u.box.value.z || loaded !== st.ground.children.length || Math.hypot(x - u.box.value.x, z - u.box.value.y) > STEP) survey(x, gy, z);
    u.eye.value.set(x, y, z);
    u.t.value = t;
  });
}
