// The buildings around campus, the Ultra city's made light (models/_surroundings/build.py):
// lazy-loaded once on high when Settings, Graphics, Scenery, Surrounding buildings is enabled, on NO_AO so shadows and GTAO skip them.
import type * as THREE from "three";
import type { Level } from "../../quality.ts";
import { fragDecl, world } from "../../life/glsl.ts";
import { patch } from "../../life/hooks.ts";
import { NO_AO } from "../../post.ts";
import { SAT_GLSL, satUniforms } from "./satellite.ts";

export const SURROUNDINGS_URL = "/models/_surroundings/surroundings.glb";

/** Surrounding neighborhoods only draw on high when their Settings switch is on. */
export const shouldShowSurroundings = (l: Level, enabled: boolean) => l === "high" && enabled;

/** Roofs show the aerial at their baked place on it (uv: world km), as the photo leans; their own colour until it is in. */
const aerialRoof = (m: THREE.Material) => patch(m, "aerialRoof", (s) => {
  world(s);
  Object.assign(s.uniforms, satUniforms);
  fragDecl(s, SAT_GLSL);
  s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vAerial;")
    .replace("#include <project_vertex>", "#include <project_vertex>\nvAerial = uv * 1000.0;");
  const base = "vec3 lifeBase = diffuseColor.rgb;"; // world(): after it, so a green roof is not read as lawn
  s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec2 vAerial;")
    .replace(base, `${base}\nif (cfSatOn > 0.5) diffuseColor.rgb = cfSatLit(texture2D(cfSatMap, (vAerial - cfSatBounds.xy) / cfSatBounds.zw).rgb);`);
});

interface Host {
  level(): Level;
  onLevel(fn: () => void): void;
  part(k: "surroundings"): THREE.Group;
  redraw(): void;
}

/** Lazy-load and toggle the batched surrounding neighborhood mesh on high quality. */
export function surroundings(st: Host, loadGlb: (url: string) => Promise<THREE.Object3D>) {
  let enabled = true;
  let loaded: THREE.Object3D | null = null;
  let loading: Promise<void> | null = null;

  function sync() {
    const show = shouldShowSurroundings(st.level(), enabled);
    const group = st.part("surroundings");
    group.visible = show;
    if (!show) loaded?.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); // gives back 45 MB of graphics memory; three uploads it again when it next draws
    if (!show || loaded || loading) return void st.redraw();
    loading = loadGlb(SURROUNDINGS_URL)
      .then((scene) => {
        const roofs = new Set<THREE.Material>();
        scene.traverse((o) => {
          if ((o as THREE.Mesh).isMesh) {
            const m = (o as THREE.Mesh).material as THREE.Material;
            if (m.name === "surroundings_roof") roofs.add(m);
            o.layers.set(NO_AO); // skip GTAO depth and sun shadow map passes
            o.castShadow = false;
            o.receiveShadow = false;
          }
        });
        roofs.forEach(aerialRoof);
        loaded = scene;
        group.add(scene);
        group.visible = shouldShowSurroundings(st.level(), enabled);
        st.redraw();
      })
      .catch((e) => {
        console.warn("surroundings.glb", e);
        loading = null; // allow retry on later switch/reload if transient
      });
  }

  st.onLevel(sync);
  return {
    setEnabled(on: boolean) {
      enabled = on;
      sync();
    },
  };
}
