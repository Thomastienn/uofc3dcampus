// Ultra graphics: the photo city (city/web) drawn in this canvas through this camera, then the route and your location over it.
// Its buildings are this app's models in the city's light. Labels are HTML, so they sit on top as always.
// shortcut: the app's own world stays loaded beside it, as open floors, walks and the 2D map still draw as High, and the city's
// GPU memory is freed only by a reload. Let the city draw those views too before shipping this.
import * as THREE from "three";
import dracoWasm from "three/examples/jsm/libs/draco/gltf/draco_decoder.wasm?url";
import dracoJs from "three/examples/jsm/libs/draco/gltf/draco_wasm_wrapper.js?url";
import type { City } from "../../city/web/src/city.js";

/** Layer of what shows over the city: unlit, with no depth test, as the city leaves no depth in the canvas. */
export const OVER = 2;
/** Frames averaged once the camera stops, then Ultra draws nothing until a change. */
const SAMPLES = 64;

export function ultra(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
  let city: City | undefined, loading: Promise<void> | undefined;
  const toCity = new THREE.Matrix4(), toApp = new THREE.Matrix4();
  // its matrices are set by hand in draw(): the two maps differ by 0.3% in scale, which position and rotation cannot hold
  const eye = Object.assign(new THREE.PerspectiveCamera(), { _reversedDepth: true, matrixAutoUpdate: false, matrixWorldAutoUpdate: false });

  async function fetchCity(progress: (share: number) => void) {
    const { lacks, makeCity } = await import("../../city/web/src/city.js");
    const no = lacks(renderer);
    if (no) throw new Error(no);
    city = await makeCity(renderer, { base: "/ultra/", models: Infinity, lite: true, draco: { js: dracoJs, wasm: dracoWasm }, progress });
    toApp.copy(toCity.fromArray(city.fromApp)).invert();
  }

  function draw() {
    if (!city) return;
    camera.updateMatrixWorld();
    eye.matrixWorld.multiplyMatrices(toCity, camera.matrixWorld);
    eye.matrixWorldInverse.multiplyMatrices(camera.matrixWorldInverse, toApp);
    eye.position.setFromMatrixPosition(eye.matrixWorld);
    eye.projectionMatrix.copy(camera.projectionMatrix);
    city.draw(eye);
    // the app's scene, only its OVER layer; a pending shadow map stays pending for the next frame drawn as High
    const { mask } = camera.layers, { background } = scene, { needsUpdate } = renderer.shadowMap;
    camera.layers.set(OVER);
    scene.background = null;
    renderer.autoClear = renderer.shadowMap.needsUpdate = false;
    renderer.render(scene, camera);
    camera.layers.mask = mask;
    scene.background = background;
    renderer.autoClear = true;
    renderer.shadowMap.needsUpdate = needsUpdate;
  }

  return {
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
