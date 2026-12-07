// High-quality surrounding non-campus procedural buildings (models/_surroundings/build.py):
// lazy-loaded once on high when Settings -> Models -> Surrounding buildings is enabled, on NO_AO so shadows and GTAO skip them.
import type * as THREE from "three";
import type { Level } from "../../quality.ts";
import { NO_AO } from "../../post.ts";

export const SURROUNDINGS_URL = "/models/_surroundings/surroundings.glb";

/** Surrounding procedural neighborhoods only draw on high when their Settings switch is on. */
export const shouldShowSurroundings = (l: Level, enabled: boolean) => l === "high" && enabled;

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
    if (!show) return void st.redraw();
    if (loaded || loading) return void st.redraw();
    loading = loadGlb(SURROUNDINGS_URL)
      .then((scene) => {
        scene.traverse((o) => {
          if ((o as THREE.Mesh).isMesh) {
            o.layers.set(NO_AO); // skip GTAO depth and sun shadow map passes
            o.castShadow = false;
            o.receiveShadow = false;
          }
        });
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
