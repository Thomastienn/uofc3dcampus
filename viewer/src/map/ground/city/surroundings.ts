// The buildings around campus, the Ultra city's made light (models/_surroundings/build.py):
// lazy-loaded once on high when Settings, Graphics, Scenery, Surrounding buildings is enabled.
import * as THREE from "three";
import type { Level } from "../../../quality.ts";
import { painted } from "../../../life/light/horizon.ts";
import { NO_AO } from "../../../frame/layers.ts";
import { hills, loadCityGround } from "./land.ts";

export const SURROUNDINGS_URL = "/models/_surroundings/surroundings.glb";

/** Surrounding neighborhoods only draw on high when their Settings switch is on. */
export const shouldShowSurroundings = (l: Level, enabled: boolean) => l === "high" && enabled;

interface Host {
  level(): Level;
  onLevel(fn: () => void): void;
  part(k: "surroundings" | "trees"): THREE.Group;
  redraw(): void;
  y(x: number, z: number): number;
  hillsMat: THREE.Material;
  renderer: { shadowMap: { needsUpdate: boolean } };
}

const file = async (name: string) => {
  const r = await fetch(`/images/${name}`);
  if (!r.ok) throw new Error(`${name}: ${r.status}`);
  return r.arrayBuffer();
};
/** The rest of the city: the lie of the land and every building, and the trees. */
export async function pastCampus(st: Host) {
  const [{ y, shape }, houses, trees, { cityHouses }, { cityTrees }] = await Promise.all([loadCityGround(st.y), file("city_buildings.bin"), file("city_trees.bin"), import("./houses.ts"), import("./trees.ts")]);
  const land = Object.assign(new THREE.Mesh(shape(), st.hillsMat), { name: "city land", renderOrder: 6 }); // after all that hides it
  land.layers.set(NO_AO);
  return { built: [land, ...cityHouses(houses, y)], trees: cityTrees(trees, y) };
}

/** Lazy-load and toggle the batched surrounding neighborhood mesh on high quality, and the rest of the city past it, where `more` loads it. */
export function surroundings(st: Host, loadGlb: (url: string) => Promise<THREE.Object3D>, more?: (st: Host) => Promise<{ built: THREE.Object3D[]; trees: THREE.Object3D[] }>) {
  let enabled = true;
  let loaded: THREE.Object3D | null = null;
  let loading: Promise<void> | null = null;
  let past: THREE.Group | null = null; // the city past campus, once it is in
  let woods: THREE.Group | null = null; // its trees, hidden with the others
  let loadingPast = false;

  function sync() {
    const show = shouldShowSurroundings(st.level(), enabled);
    const group = st.part("surroundings");
    if (group.visible !== show) st.renderer.shadowMap.needsUpdate = true;
    group.visible = show;
    if (woods) woods.visible = show;
    hills.value = show && past ? 1 : 0;
    painted.value = 1 - hills.value;
    if (!show) for (const all of [loaded, past, woods]) all?.traverse((o) => (o as THREE.Mesh).geometry?.dispose()); // gives back 45 MB of graphics memory; three uploads it again when it next draws
    if (show && loaded && !past) addPast();
    if (!show || loaded || loading) return void st.redraw();
    loading = Promise.all([loadGlb(SURROUNDINGS_URL), import("./cladding.ts")]) // its shaders are no part of the start script
      .then(([scene, { aerialRoof, cladWalls }]) => {
        const roofs = new Set<THREE.Material>(), walls = new Set<THREE.Material>();
        scene.traverse((o) => {
          if ((o as THREE.Mesh).isMesh) {
            const m = (o as THREE.Mesh).material as THREE.Material;
            if (m.name === "surroundings_roof") roofs.add(m);
            if (m.name === "surroundings_wall") walls.add(m);
            o.castShadow = o.receiveShadow = true;
          }
        });
        roofs.forEach(aerialRoof);
        walls.forEach(cladWalls);
        loaded = scene;
        group.add(scene);
        group.visible = shouldShowSurroundings(st.level(), enabled);
        st.renderer.shadowMap.needsUpdate = true;
        st.redraw();
        addPast();
      })
      .catch((e) => {
        console.warn("surroundings.glb", e);
        loading = null; // allow retry on later switch/reload if transient
      });
  }

  function addPast() {
    if (!more || loadingPast) return;
    loadingPast = true;
    more(st).then(({ built, trees }) => {
      st.part("surroundings").add((past = new THREE.Group().add(...built)));
      st.part("trees").add((woods = new THREE.Group().add(...trees)));
      sync();
    }).catch((e) => console.warn("the city round campus", e)).finally(() => void (loadingPast = false)); // asked again at the next switch
  }

  st.onLevel(sync);
  return {
    setEnabled(on: boolean) {
      enabled = on;
      sync();
    },
  };
}
