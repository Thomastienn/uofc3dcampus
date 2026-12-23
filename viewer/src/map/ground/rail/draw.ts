// The Red Line's track beside campus: four draw calls. The bed at Low and up, with ties and rails painted by its shader; from Medium
// the rails, poles and barriers as one mesh, the wires as one set of lines, and the ties within NEAR of the camera as instances.
// Nothing at Very low (the "trains" kind is hidden there), where the map's flat strip shows.
import * as THREE from "three";
import { onYear, THIS_YEAR } from "../../../campus/years/past";
import { patch, surface } from "../../../life/hooks";
import { PRESETS } from "../../../quality";
import type { Stage } from "../../../stage";
import { ui } from "../../../ui/store.ts";
import { GAUGE, headAt, TIE, wires, type Railway } from "./line";
import { beds, fences, rails, Shape, stands, ties } from "./mesh";

const OPENED = 1987; // the line reached University in September 1987 (models/STN_UNIVERSITY/refpack/REFS.md)
const NEAR = 85, MOVE = 8; // m: ties as models round the camera; how far it moves before they are picked again
const FAR_RAIL = 220; // m past which the rails are only painted
const TIES = 900; // the most ties within NEAR: four tracks at a crossover
const WIRE = 0x3a3d40;

let head: ReturnType<typeof headAt> | undefined;
/** Rail head y at a spot on the track, for the trains; undefined off it or before the map is in. */
export const railY = (x: number, z: number) => head?.(x, z)?.y;

function mesh(s: Shape, extra: string, size: number, mat: THREE.Material) {
  const c = new THREE.Color(), col = new Float32Array(s.col.length);
  for (let i = 0; i < col.length; i += 3) c.setRGB(s.col[i], s.col[i + 1], s.col[i + 2], THREE.SRGBColorSpace).toArray(col, i);
  const g = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(s.pos, 3)).setAttribute("color", new THREE.BufferAttribute(col, 3))
    .setAttribute(extra, new THREE.Float32BufferAttribute(s.extra, size));
  g.computeVertexNormals();
  const m = new THREE.Mesh(g, mat);
  m.receiveShadow = true;
  return m;
}

/** Ties, rust and rails on the bed, each fading to its mean where it is finer than a pixel, so nothing shimmers. */
const paint = (m: THREE.Material) => patch(m, "railBed", (s) => {
  s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 aRail;\nvarying vec3 vRail;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvRail = aRail;");
  s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vRail;").replace("#include <color_fragment>", `#include <color_fragment>
  {
    float v = abs(vRail.y), fv = max(fwidth(vRail.y), 1e-4), fs = max(fwidth(vRail.x), 1e-4);
    vec2 g = floor(vRail.xy * 22.0);
    float stone = fract(sin(dot(g, vec2(12.9898, 78.233))) * 43758.5453) - 0.5;
    float ballast = step(vRail.z, 0.5), paved = step(1.5, vRail.z);
    diffuseColor.rgb *= 1.0 + stone * mix(0.08, 0.34, ballast) * (1.0 - smoothstep(0.02, 0.07, max(fv, fs)));
    float d = abs(fract(vRail.x / ${TIE} + 0.5) - 0.5) * ${TIE};
    float tie = mix(clamp((0.125 - d) / fs + 0.5, 0.0, 1.0), 0.37, smoothstep(0.2, 0.5, fs)) * clamp((1.25 - v) / fv + 0.5, 0.0, 1.0) * (1.0 - paved);
    float rail = abs(v - ${(GAUGE / 2 + 0.035).toFixed(4)});
    // brake dust and rust lie along the rails, darkest on the ties
    float rust = (1.0 - smoothstep(0.05, 0.38, rail)) * (1.0 - paved);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.33, 0.30, 0.25), tie * mix(0.35, 0.75, ballast));
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.13, 0.075, 0.045), rust * mix(0.3, 0.62, tie));
    float line = clamp((0.06 - rail) / fv + 0.5, 0.0, 1.0) * min(1.0, 0.14 / fv);
    diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.16, 0.11, 0.08), line);
  }`);
});
/** Far rails sink into the bed: thinner than a pixel, they would crawl. */
const sink = (m: THREE.Material) => patch(m, "railFar", (s) => {
  s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nattribute float aThin;")
    .replace("#include <begin_vertex>", `#include <begin_vertex>\nif (aThin > 0.5 && distance(position, cameraPosition) > ${FAR_RAIL}.0) transformed.y -= 1.0;`);
});
/** A wire is one pixel at any distance: it fades instead of growing. */
const fade = (m: THREE.Material) => patch(m, "railWire", (s) => {
  s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying float vAway;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvAway = distance(position, cameraPosition);");
  s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vAway;").replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.a *= clamp(45.0 / vAway, 0.0, 0.9) * (1.0 - smoothstep(500.0, 900.0, vAway));");
});

function tiesNear(all: number[], redraw: () => void) {
  const g = new THREE.BoxGeometry(0.25, 0.2, 2.5).translate(0, -0.1, 0);
  const m = new THREE.InstancedMesh(g, surface(new THREE.MeshLambertMaterial({ color: 0x9d968a })), TIES);
  const o = new THREE.Object3D(), last = new THREE.Vector3(Infinity, 0, 0);
  m.count = 0;
  m.frustumCulled = false; // its instances move with the camera
  m.receiveShadow = true;
  m.onBeforeRender = (_r, _s, camera) => {
    const e = last.distanceTo(camera.position);
    if (e < MOVE) return;
    last.copy(camera.position);
    let n = 0;
    for (let i = 0; i < all.length && n < TIES; i += 4) {
      const dx = all[i] - last.x, dy = all[i + 1] - last.y, dz = all[i + 2] - last.z;
      if (dx * dx + dy * dy + dz * dz > NEAR * NEAR) continue;
      o.position.set(all[i], all[i + 1], all[i + 2]);
      o.rotation.y = all[i + 3];
      o.updateMatrix();
      m.setMatrixAt(n++, o.matrix);
    }
    if (!n && !m.count) return;
    m.count = n;
    m.instanceMatrix.needsUpdate = true;
    redraw(); // this frame's instances are already sent
  };
  return m;
}

export function drawRail(st: Stage, r: Railway | undefined) {
  if (!r) return; // an osm.bin baked before the track
  head = headAt(r.tracks);
  const near = (x: number, z: number) => head!(x, z, 12), { y } = st, group = new THREE.Group(), fine = new THREE.Group();
  group.name = "rail";
  const bed = surface(new THREE.MeshLambertMaterial({ vertexColors: true }));
  paint(bed);
  group.add(mesh(beds(r, y), "aRail", 3, bed), fine);
  st.part("trains").add(group);
  let made = false;
  const show = () => {
    const { year } = ui.get();
    group.visible = (year ?? THIS_YEAR) >= OPENED;
    fine.visible = st.graphics().trees > PRESETS.low.trees; // Low: the bed alone
    if (fine.visible && !made) {
      made = true;
      const solid = rails(r, stands(r, y, near));
      const mat = surface(new THREE.MeshLambertMaterial({ vertexColors: true }));
      sink(mat);
      const m = mesh(solid, "aThin", 1, mat);
      m.castShadow = true;
      const lines = new THREE.LineBasicMaterial({ color: WIRE, transparent: true, depthWrite: false });
      fade(lines);
      fine.add(m, tiesNear(ties(r), st.redraw), new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([...wires(r), ...fences(y, near)], 3)), lines));
    }
    st.renderer.shadowMap.needsUpdate = true;
    st.redraw();
  };
  show();
  onYear(show);
  st.onLevel(async () => show());
}
