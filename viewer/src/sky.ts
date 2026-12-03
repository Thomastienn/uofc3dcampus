// Image-based light for the PBR exteriors: three's physical sky (Preetham) prefiltered once at startup,
// so glass and metal reflect a blue sky with a bright horizon instead of a flat tint.
import * as THREE from "three";
import { Sky } from "three/addons/objects/Sky.js";

/** PMREM of a clear sky lit from `sun` (a direction, like the sun light's position). */
export function skyEnvironment(renderer: THREE.WebGLRenderer, sun: THREE.Vector3) {
  const sky = new Sky();
  sky.scale.setScalar(50); // inside the PMREM cube camera's far plane (100)
  const u = sky.material.uniforms;
  u.sunPosition.value.copy(sun);
  u.showSunDisc.value = 0; // the sun light already gives the highlight; a disc this bright would spark on every glossy face
  u.cloudCoverage.value = 0;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new THREE.Scene().add(sky)).texture;
  pmrem.dispose();
  sky.geometry.dispose();
  sky.material.dispose();
  return env;
}
