// An opened building keeps its outside model, cut open: each column of it ends just over the topmost floor shown there, so the real
// walls stand round the plan. One shader edit on the exterior materials, for the instances exterior.ts flags.
import * as THREE from "three";
import { fragDecl, world } from "../../life/glsl.ts";
import { patch } from "../../life/hooks.ts";
import { mats } from "../../mesh.ts";
import { WALL_H } from "../building.ts";
import type { Built, BuiltFloor } from "../scene.ts";
import { plate } from "./floorBatch.ts";
import { floorMats } from "./floorLook.ts";

/** An instance's colour alpha (exterior.ts) when its building is cut open; 1 else. */
export const CUT = 2;
/** ... GROW + y when it stands up to the world height y only (campus/years/sites.ts). */
export const GROW = 1000;
const SIZE = 1024, NONE = -1000, MARGIN = 4; // pixels of the map of heights, its "no floor here", m kept round the buildings
/** The map of heights while no plan is shown. */
const nowhere = new THREE.DataTexture(new Float32Array([NONE]), 1, 1, THREE.RedFormat, THREE.FloatType);
nowhere.needsUpdate = true;
const uniforms = {
  cfCutMap: { value: nowhere as THREE.Texture },
  cfCutRect: { value: new THREE.Vector4(0, 0, 1, 1) },
  /** World y where a building ends off its plan. */
  cfCutAll: { value: -Infinity },
};
/** The same for the photo city (ultra/city.ts). */
export const cuts = { map: uniforms.cfCutMap, rect: uniforms.cfCutRect, all: uniforms.cfCutAll, drawn: 0 };

const TOP = `
uniform sampler2D cfCutMap;
uniform vec4 cfCutRect;
float cfTop(vec2 xz) { return texture2D(cfCutMap, (xz - cfCutRect.xy) / cfCutRect.zw).r; }`;
const DECL = `${TOP}
uniform float cfCutAll;
varying float vCut;`;
// (city/web/src/model.glsl.js has the same formula)
// a model's wall inside the plan's outline goes down to the plan's floor (the plan draws the wall there); one outside it stands as high as the plan's walls,
// and so does a tower's wall just outside its own floors but over a wider one below; that one's roof does not
const BODY = `
vec3 cutN = cross(dFdx(vLifeW), dFdy(vLifeW));
if (vCut > 500.0) {
  if (vLifeW.y > vCut - ${GROW}.0) discard;
} else if (vCut > 0.5) {
  float here = cfTop(vLifeW.xz), top = here;
  bool on = here > ${NONE + 1}.0;
  if (!on || abs(cutN.y) < 0.5 * length(cutN)) for (int i = 0; i < (on ? 8 : 16); i++) {
    float a = float(i) * 0.785398;
    top = max(top, cfTop(vLifeW.xz + (i < 8 ? 0.7 : 2.0) * vec2(cos(a), sin(a))));
  }
  top = on && top < here + 1.0 ? here - 0.25 : top > ${NONE + 1}.0 ? top + ${WALL_H.toFixed(2)} : cfCutAll;
  if (vLifeW.y > top) discard;
}
#include <clipping_planes_fragment>`;

const done = new WeakSet<THREE.Material>();
/** Let an exterior's material be cut open (exterior.ts, as it packs the models). */
export function cuttable(m: THREE.Material) {
  if (done.has(m)) return;
  done.add(m);
  patch(m, "cutaway", (s) => {
    world(s);
    fragDecl(s, DECL);
    Object.assign(s.uniforms, uniforms);
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying float vCut;").replace("#include <color_vertex>", `#include <color_vertex>
      vCut = 0.0;
      #ifdef USE_BATCHING_COLOR
        vCut = vColor.a > 1.5 ? vColor.a : 0.0;
        vColor.a = 1.0;
      #endif`);
    s.fragmentShader = s.fragmentShader.replace("#include <clipping_planes_fragment>", BODY);
  });
}

/** The shadow of the exteriors: one that stands in part (GROW) throws that part's, closed at its top. */
export const grownShadow = new THREE.MeshDepthMaterial();
grownShadow.onBeforeCompile = (s) => {
  s.vertexShader = s.vertexShader.replace("#include <project_vertex>", `
    #ifdef USE_BATCHING_COLOR
      float up = getBatchingColor(getIndirectIndex(gl_DrawID)).a - ${GROW}.0;
      if (up > -500.0) {
        vec4 at = batchingMatrix * vec4(transformed, 1.0);
        transformed = (inverse(batchingMatrix) * vec4(at.x, min(at.y, up), at.zw)).xyz;
      }
    #endif
    #include <project_vertex>`);
};

// The edge of a floor under a higher one, or a sliver of it beside one, is not drawn: it would stand out of the outside wall where plan and
// model part. Only where no floor of its height goes on beyond (a hall under a tower does); the rest shows through glass and under overhangs.
for (const m of [plate, mats.wall, mats.line, ...Object.values(floorMats)]) patch(m, "covered", (s) => {
  world(s);
  Object.assign(s.uniforms, uniforms);
  s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>${TOP}\nuniform float cfCutAll;`)
    .replace("#include <clipping_planes_fragment>", `if (vLifeW.y < cfCutAll - ${(WALL_H + 1).toFixed(2)}) { // not the topmost floor
      float hi = cfTop(vLifeW.xz), lo = hi;
      for (int i = 0; i < 8; i++) {
        float a = float(i) * 0.785398, t = cfTop(vLifeW.xz + 1.5 * vec2(cos(a), sin(a)));
        hi = max(hi, t), lo = min(lo, t);
      }
      if (hi > vLifeW.y + 1.0 && lo < vLifeW.y - ${(WALL_H + 0.5).toFixed(2)}) discard;
    }
#include <clipping_planes_fragment>`);
});

/** The shadows on the ground (lighting/land.ts) are not drawn under a shown plan: on a hill they would cut through its ground floor. */
export const offPlans = (m: THREE.Material) => patch(m, "off plans", (s) => {
  world(s);
  Object.assign(s.uniforms, uniforms);
  s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>${TOP}`)
    .replace("#include <logdepthbuf_fragment>", `#include <logdepthbuf_fragment>\nif (cfTop(vLifeW.xz) > ${NONE + 1}.0) discard;`);
});

/** Writes each fragment's world y. */
const height = new THREE.ShaderMaterial({
  side: THREE.DoubleSide,
  vertexShader: `varying float vY;
#include <common>
#include <batching_pars_vertex>
void main() {
  #include <batching_vertex>
  #include <begin_vertex>
  #include <project_vertex>
  vY = (modelMatrix * batchingMatrix * vec4(position, 1.0)).y;
}`,
  fragmentShader: "varying float vY;\nvoid main() { gl_FragColor = vec4(vY); }",
});

/** Keeps the map of heights: call with the buildings cut open before each render; it draws only when a shown floor came, went or moved. */
export function cutter(renderer: THREE.WebGLRenderer) {
  const target = new THREE.WebGLRenderTarget(SIZE, SIZE, { type: THREE.HalfFloatType, format: THREE.RedFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
  const eye = new THREE.OrthographicCamera(), clear = new THREE.Color(), none = new THREE.Color().setRGB(NONE, NONE, NONE, THREE.LinearSRGBColorSpace);
  eye.up.set(0, 0, 1);
  let was = "";
  /** The plates of the floors shown, from straight above: the nearest is the topmost floor. */
  function draw(plates: THREE.BatchedMesh[]) {
    const box = new THREE.Box3(), one = new THREE.Box3();
    for (const p of plates) p.updateWorldMatrix(true, false), p.updateMatrixWorld(), box.union(p.boundingSphere!.clone().applyMatrix4(p.matrixWorld).getBoundingBox(one));
    const x = (box.min.x + box.max.x) / 2, z = (box.min.z + box.max.z) / 2, r = Math.max(box.max.x - box.min.x, box.max.z - box.min.z) / 2 + MARGIN;
    Object.assign(eye, { left: -r, right: r, top: r, bottom: -r, near: 0, far: box.max.y - box.min.y + 2 });
    eye.position.set(x, box.max.y + 1, z);
    eye.lookAt(x, box.min.y, z);
    eye.updateProjectionMatrix();
    eye.updateMatrixWorld();
    uniforms.cfCutRect.value.set(x + r, z - r, -2 * r, 2 * r); // seen from above with +z up, +x runs to the left
    const { autoClear } = renderer, to = renderer.getRenderTarget(), alpha = renderer.getClearAlpha();
    renderer.getClearColor(clear);
    renderer.setRenderTarget(target);
    renderer.setClearColor(none, 1);
    renderer.clear();
    renderer.autoClear = false;
    for (const p of plates) {
      const { material, frustumCulled } = p;
      p.material = height, p.frustumCulled = false;
      renderer.render(p, eye);
      p.material = material, p.frustumCulled = frustumCulled;
    }
    renderer.autoClear = autoClear;
    renderer.setRenderTarget(to);
    renderer.setClearColor(clear, alpha);
  }
  /** `y`: a floor's height in the world. */
  return (open: Built[], y: (f: BuiltFloor) => number) => {
    const floors = open.flatMap((b) => b.floors).filter((f) => f.group.visible), key = floors.map((f) => `${f.id} ${y(f)}`).join();
    if (key === was) return;
    was = key;
    cuts.drawn++;
    // shortcut: with two buildings open (a route's crossing) what overhangs both plans ends at the higher one; per building once that shows
    uniforms.cfCutAll.value = Math.max(...floors.map(y)) + WALL_H;
    const plates = open.flatMap((b) => b.group.children.filter((c): c is THREE.BatchedMesh => c.name === "floorBatch" && (c as THREE.BatchedMesh).material === plate));
    uniforms.cfCutMap.value = plates.length ? target.texture : nowhere; // a scan has no plate, so its building is cut level
    if (plates.length) draw(plates);
  };
}
