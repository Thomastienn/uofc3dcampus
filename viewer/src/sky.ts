// Reflections for the PBR models: three's physical sky (Preetham) prefiltered once at startup,
// so glass and metal reflect a blue sky with a bright horizon instead of a flat tint.
import * as THREE from "three";
import { Sky } from "three/addons/objects/Sky.js";

/** The sky PMREM every reflectSky material samples; set by bakeSky. */
const skyMap = { value: null as THREE.Texture | null };

/** Prefilter a clear sky lit from `sun` (a direction, like the sun light's position) for reflectSky. */
export function bakeSky(renderer: THREE.WebGLRenderer, sun: THREE.Vector3) {
  const sky = new Sky();
  sky.scale.setScalar(50); // inside the PMREM cube camera's far plane (100)
  const u = sky.material.uniforms;
  u.sunPosition.value.copy(sun);
  u.showSunDisc.value = 0; // the sun light already gives the highlight; a disc this bright would spark on every glossy face
  u.cloudCoverage.value = 0;
  const pmrem = new THREE.PMREMGenerator(renderer);
  // 256 px, the PMREM minimum, like scene.environment: the shader's ENVMAP_MAX_LOD comes from that one and must fit both
  skyMap.value = pmrem.fromScene(new THREE.Scene().add(sky)).texture;
  pmrem.dispose();
  sky.geometry.dispose();
  sky.material.dispose();
}

// getIBLRadiance reads the sky; getIBLIrradiance keeps scene.environment, as the sky's diffuse light tints painted faces icy blue.
// 0.625: reflections at the 0.25 intensity they were tuned at, under the scene's 0.4
const pars = THREE.ShaderChunk.envmap_physical_pars_fragment.replace(
  "textureLod( envMap, envMapRotation * reflectVec, roughnessToMip( roughness ) )",
  "textureLod( skyMap, envMapRotation * reflectVec, roughnessToMip( roughness ) ) * 0.625",
);

/** Make a loaded material reflect the sky (bakeSky): glass and metal show it, rough paint barely does. */
export function reflectSky<M extends THREE.Material>(m: M): M {
  m.onBeforeCompile = (s) => {
    s.uniforms.skyMap = skyMap;
    s.fragmentShader = s.fragmentShader.replace("#include <envmap_physical_pars_fragment>", `uniform samplerCube skyMap;\n${pars}`);
  };
  return m;
}
