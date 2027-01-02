// Grass blades on the lawns near the eye on High: thousands of small solid leaves in two draws, dense at one's feet and thinning out into
// the shader lawn by some 45 m, longer along paths, walls and trunks. The other levels have the plain tufts of life/blades.ts.
import * as THREE from "three";
import { beforehand, built } from "../../../frame/ahead";
import { NO_AO } from "../../../post";
import type { Stage } from "../../../stage";
import { satUniforms } from "../../../map/ground/satellite";
import { dandelions } from "../../clock";
import { world } from "../../glsl";
import { lookDate, onClock, patch, snowCover, surface } from "../../hooks";
import { greenU } from "../grass";
import { closeUniforms } from "../ground/close";
import { litterU } from "../litter";
import { lawnMap } from "./lawnMap";
import { BLADE_LEAVES, BLADE_LIGHT, BLADE_PARS, BLADE_VERT } from "./sward";
import { cellShape, cellsRound, LAYERS, most } from "./tiles";

/** m of the eye over the ground where the blades begin to go, and where none is left: the map view draws none. */
const LOW = 9, HIGH = 22;

export function nearBlades(st: Stage) {
  const map = lawnMap(st);
  const u = {
    bl_map: { value: map.texture }, bl_box: { value: map.box }, bl_high: { value: 0 }, bl_low: { value: 0 }, bl_t: { value: 0 }, bl_px: { value: 0 },
    bl_green: greenU, bl_snow: { value: 0 }, bl_yellow: { value: 0 }, bl_clover: { value: 0 },
  };
  const mat = new THREE.MeshLambertMaterial({ side: THREE.DoubleSide });
  patch(mat, "nearBlades", (s) => {
    Object.assign(s.uniforms, u, satUniforms, closeUniforms);
    world(s);
    s.vertexShader = s.vertexShader.replace("#include <common>", `#include <common>\n${BLADE_PARS}`).replace("#include <begin_vertex>", BLADE_VERT);
    s.fragmentShader = s.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vBlade, vBladeUp;\nvarying float vThin;")
      .replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb = vBlade;")
      .replace("#include <emissivemap_fragment>", `${BLADE_LEAVES}\n#include <emissivemap_fragment>`)
      .replace("#include <normal_fragment_begin>", "#include <normal_fragment_begin>\nnormal = normalize((viewMatrix * vec4(vBladeUp, 0.0)).xyz);") // on both sides: lit as the lawn is
      .replace("#include <lights_fragment_end>", `${BLADE_LIGHT}\n#include <lights_fragment_end>`);
  });
  surface(mat);

  const draws = LAYERS.map((layer) => {
    const g = new THREE.InstancedBufferGeometry(), { at, index } = cellShape(layer), cells = new THREE.InstancedBufferAttribute(new Float32Array(3 * most(layer)), 3);
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array((at.length / 4) * 3), 3)); // three wants one
    g.setAttribute("blade", new THREE.BufferAttribute(at, 4));
    g.setAttribute("cell", cells.setUsage(THREE.DynamicDrawUsage));
    g.setIndex(new THREE.BufferAttribute(index, 1));
    const mesh = new THREE.Mesh(g, mat);
    mesh.name = "blades";
    mesh.frustumCulled = false; // cell by cell below
    mesh.receiveShadow = true;
    mesh.visible = false;
    mesh.layers.set(NO_AO);
    st.ground.add(mesh);
    return { layer, g, cells, mesh };
  });

  const season = () => {
    const d = lookDate(), m = d.getMonth();
    u.bl_snow.value = snowCover(d);
    u.bl_yellow.value = Math.max(0.75 * dandelions(d), m > 4 && m < 9 ? 0.1 : 0); // thick in late May, a few all summer
    u.bl_clover.value = m > 4 && m < 8 ? 0.5 : 0;
    // the discard only while leaves lie, so that early depth stays on for the rest of the year
    const fall = litterU.value > 0;
    if (fall === (mat.defines?.BLADE_FALL !== undefined)) return;
    mat.defines = fall ? { BLADE_FALL: "" } : {};
    mat.needsUpdate = true;
  };
  season();
  onClock(season);
  st.onLevel(season);

  beforehand(async () => void (await Promise.all([map.ahead(), built(st, [[draws[0].mesh, mat]])])));

  const frustum = new THREE.Frustum(), m = new THREE.Matrix4(), ball = new THREE.Sphere();
  st.animate((t) => {
    const { camera } = st, { x, y, z } = camera.position, g = st.graphics(), gy = st.y(x, z), high = y - gy;
    const able = g.scenery && g.lighting && !g.ultra, on = able && high < HIGH && u.bl_snow.value < 0.6;
    for (const { mesh } of draws) mesh.visible = on;
    if (!able) map.free();
    if (!on) return;
    map.follow(x, gy, z);
    u.bl_high.value = high;
    u.bl_low.value = 1 - THREE.MathUtils.smoothstep(high, LOW, HIGH);
    u.bl_t.value = t;
    u.bl_px.value = (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2))) / st.renderer.domElement.height;
    camera.updateMatrixWorld();
    frustum.setFromProjectionMatrix(m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse), camera.coordinateSystem, camera.reversedDepth);
    const seen = (cx: number, cz: number, r: number) => frustum.intersectsSphere(ball.set(ball.center.set(cx, st.y(cx, cz), cz), r + 0.3));
    for (const { layer, g, cells } of draws) {
      g.instanceCount = cellsRound(layer, x, z, seen, cells.array as Float32Array);
      cells.clearUpdateRanges();
      cells.addUpdateRange(0, 3 * g.instanceCount);
      cells.needsUpdate = true;
    }
  });
}
