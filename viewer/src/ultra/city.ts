// Ultra graphics: the photo city (city/web) drawn in this canvas through this camera, at the app's time and season, then the app's own
// scene over it, less what the city draws itself. Its buildings are this app's models in the city's light.
// shortcut: the app's own buildings, trees and ground stay loaded beside it, and the city's GPU memory is freed only by a reload.
import * as THREE from "three";
import dracoWasm from "three/examples/jsm/libs/draco/gltf/draco_decoder.wasm?url";
import dracoJs from "three/examples/jsm/libs/draco/gltf/draco_wasm_wrapper.js?url";
import type { City, Look } from "../../../city/web/src/city.js";
import { zoneUniforms } from "../campus/modes/zoneShader";
import { cuts } from "../campus/plan/cut";
import { sunAt } from "../life/clock";
import { lampU } from "../life/light/lampLight";
import { lookDate } from "../life/hooks";
import { greenU } from "../life/nature/grass";
import { litterU } from "../life/nature/litter";
import { dropU, freshU, goldU } from "../life/nature/trees";
import { frozenU, pavedSnowU, snowU } from "../life/winter/snow";
import type { Graphics } from "../quality";
import type { ModelKind } from "../ui/settings/models";
import { ui } from "../ui/store";
import { cityLight } from "./light";
import { renderWithout, replaced } from "./replaced";

/** Frames averaged once the camera stops and nothing changes. */
const SAMPLES = 64;

export interface World {
  renderer: THREE.WebGLRenderer; scene: THREE.Scene; camera: THREE.PerspectiveCamera; sun: THREE.DirectionalLight;
  ground: THREE.Group; parts: Map<ModelKind, THREE.Group>; graphics: () => Graphics; exterior: Look["buildings"];
}

export function photoCity({ renderer, scene, camera, sun, ground, parts, graphics, exterior }: World) {
  let city: City | undefined, loading: Promise<void> | undefined;
  const toCity = new THREE.Matrix4(), toApp = new THREE.Matrix4(), from = new THREE.Vector3();
  // its matrices are set by hand in draw(): the two maps differ by 0.3% in scale, which position and rotation cannot hold
  const eye = Object.assign(new THREE.PerspectiveCamera(), { _reversedDepth: true, matrixAutoUpdate: false, matrixWorldAutoUpdate: false });

  async function fetchCity(progress: (share: number) => void) {
    const { lacks, makeCity } = await import("../../../city/web/src/city.js");
    const no = lacks(renderer);
    if (no) throw new Error(no);
    city = await makeCity(renderer, { base: "/ultra/", packed: true, models: Infinity, draco: { js: dracoJs, wasm: dracoWasm }, progress });
    toApp.copy(toCity.fromArray(city.fromApp)).invert();
  }

  function look(): Look {
    const g = graphics(), shown = (k: ModelKind) => parts.get(k)?.visible ?? true;
    from.subVectors(sun.position, sun.target.position).normalize();
    const s = sunAt(lookDate());
    return {
      ...cityLight(s, s.elevation, from),
      uCold: [snowU.value, frozenU.value, 1 - greenU.value, litterU.value],
      uLeaf: [goldU.value, dropU.value, freshU.value],
      uNewSnow: [pavedSnowU.value, 0],
      uPlain: [ui.get().layers.textures ? 0 : 1, 0],
      ground: ground.visible, around: shown("surroundings"), trees: shown("trees") ? g.trees : 0, cars: shown("cars") && g.cars > 0,
      buildings: exterior, cut: cuts, lamps: lampU.cfLampMap.value, zones: zoneUniforms,
    };
  }

  function draw() {
    if (!city) return;
    camera.updateMatrixWorld();
    eye.matrixWorld.multiplyMatrices(toCity, camera.matrixWorld);
    eye.matrixWorldInverse.multiplyMatrices(camera.matrixWorldInverse, toApp);
    eye.position.setFromMatrixPosition(eye.matrixWorld);
    eye.projectionMatrix.copy(camera.projectionMatrix);
    city.dress(look());
    city.draw(eye, undefined, SAMPLES);
    const { background } = scene;
    scene.background = null;
    renderer.autoClear = false; // the city's picture and depth stay under the app's scene
    renderWithout(replaced(scene, ground, parts), sun, () => renderer.render(scene, camera));
    renderer.autoClear = true;
    scene.background = background;
  }

  return {
    /** The site has the city's files and the GPU can draw it. */
    offered: async () => {
      const r = await fetch("/ultra/light.json").catch(() => null); // a missing file may answer with the app's page
      return !!r?.ok && !!r.headers.get("content-type")?.includes("json") && !(await import("../../../city/web/src/city.js")).lacks(renderer);
    },
    /** Fetch the city once; after a failure the next call tries again. */
    load: (progress: (share: number) => void) => (loading ??= fetchCity(progress).catch((e) => {
      loading = undefined;
      throw e;
    })),
    ready: () => !!city,
    draw,
    /** While the view holds still: one more frame to average in, until all are. */
    refine: () => void (city && city.samples < SAMPLES && draw()),
  };
}
