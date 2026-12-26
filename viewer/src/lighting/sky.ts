// Reflections for the PBR models: three's physical sky (Preetham) prefiltered once at startup,
// so glass and metal reflect a blue sky with a bright horizon instead of a flat tint.
import * as THREE from "three";
import { Sky } from "three/addons/objects/Sky.js";

/** The sky PMREM every reflectSky material samples; set by bakeSky. */
const skyMap = { value: null as THREE.Texture | null };
let baked: THREE.WebGLRenderTarget | null = null;

/** Prefilter a clear sky lit from `sun` (a direction, like the sun light's position) for reflectSky. */
export function bakeSky(renderer: THREE.WebGLRenderer, sun: THREE.Vector3) {
  const sky = new Sky();
  sky.scale.setScalar(50); // inside the PMREM cube camera's far plane (100)
  const u = sky.material.uniforms;
  u.sunPosition.value.copy(sun);
  u.showSunDisc.value = 0; // the sun light already gives the highlight; a disc this bright would spark on every glossy face
  u.cloudCoverage.value = 0.3; // clouds in glass reflections too; baked once, so free per frame
  const pmrem = new THREE.PMREMGenerator(renderer);
  // 256 px, the PMREM minimum, like scene.environment: the shader's ENVMAP_MAX_LOD comes from that one and must fit both
  baked?.dispose(); // life/light/daylight.ts re-bakes as the sun moves
  baked = pmrem.fromScene(new THREE.Scene().add(sky));
  skyMap.value = baked.texture;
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
  const prevKey = m.customProgramCacheKey;
  m.onBeforeCompile = (s) => {
    s.uniforms.skyMap = skyMap;
    s.fragmentShader = s.fragmentShader.replace("#include <envmap_physical_pars_fragment>", `uniform samplerCube skyMap;\n${pars}`);
  };
  // keep a distinct program cache key even after life/hooks.ts patch() wraps onBeforeCompile
  m.customProgramCacheKey = () => prevKey.call(m) + "sky";
  return m;
}

/** The clear sky by elevation (degrees): pale only near the horizon, as real air is. */
const SKY_STOPS: [deg: number, color: string][] = [[90, "#4f86c4"], [18, "#8db8e0"], [6, "#bfd6ea"], [0, "#eef1f4"]];

/** The background at low to high: the clear sky by elevation, as an equirect canvas. clouds.ts has its clouds, life/light/skyDome.ts draws both. */
export function clearSky() {
  const W = 4, H = 1024;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const grad = g.createLinearGradient(0, 0, 0, H / 2);
  for (const [deg, c] of SKY_STOPS) grad.addColorStop(1 - deg / 90, c);
  g.fillStyle = grad;
  g.fillRect(0, 0, W, H / 2);
  g.fillStyle = SKY_STOPS.at(-1)![1];
  g.fillRect(0, H / 2, W, H / 2);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.generateMipmaps = false; // skyDome reads lod 0; saves 1/3 VRAM and mip generation
  tex.minFilter = THREE.LinearFilter;
  tex.onUpdate = () => (c.width = c.height = 0); // free the CPU canvas backing store once uploaded
  return tex;
}
