// Fallen leaves through the fall, on every level but very low: the map of where the broadleaf crowns drop theirs (leafmap.ts),
// which the ground (litter.ts) and the falling leaves (falling.ts) read, the drifts round the buildings (shelter.ts), and leaf
// the windrows swept off the paths (swept.ts) and piles (models/_props/props_leaves.py) where those lie thick.
import * as THREE from "three";
import type { Stage } from "../../stage";
import { groundTint } from "../../lighting/look";
import { MAP_KINDS } from "../../map/ground/osmGround";
import { bare, leafPiles, leavesLie } from "../clock";
import { lastingSnow, lookDate, onBuilt, onClock, onDressed, patch, snowCover } from "../hooks";
import { mapLines } from "../movers/lines";
import { fleet, glbMesh, movers } from "../movers/movers";
import { type Crown, type LeafMap, leafMap, pileSpots, type Shelter, stacked } from "./leafmap";
import { shelter } from "./shelter";
import { type Swept, swept } from "./swept";

const blank = () => Object.assign(new THREE.DataTexture(new Uint8Array(4), 1, 1), { needsUpdate: true });
/** The leaf map (leafmap.ts: r, g, b the near, grove and far spreads, 0..1) over a box of the campus (min x, min z, 1 / width,
 *  1 / depth, m). */
export const leafMapU = { value: blank() }, leafBoxU = { value: new THREE.Vector4(0, 0, 1, 1) };
/** The drifts round the buildings (shelter.ts: r 0..1) over their box, the same way. */
export const driftBoxU = { value: new THREE.Vector4(0, 0, 1, 1) };
/** The windrows along the paths (swept.ts: r 0..1) over their box, the same way. */
export const sweptBoxU = { value: new THREE.Vector4(0, 0, 1, 1) };
/** Both in one texture, and where in it each is (leafmap.ts stacked). */
export const banksMapU = { value: blank() }, driftInU = { value: new THREE.Vector4(0, 0, 0, 0) }, sweptInU = { value: new THREE.Vector4(0, 0, 0, 0) };
/** m from the main campus's middle (the world origin) the leaves reach: 2.5 m texels. shortcut: the other campuses and the
 *  city trees farther out get none; tile the map if they need them. */
const REACH = 1500;
const MAX_PILES = 3000;
const KINDS = ["leaf_pile", "leaf_pile_2", "leaf_pile_3"];
/** m a pile sits into the ground, so no lawn shows under its rim on a slope. */
const SINK = 0.04;

/** Each broadleaf copy in the trees batch (map/dressing.ts marks evergreens' vertices lifeNeedle 1): its base and crown radius, m. */
function broadleaf(b: THREE.BatchedMesh) {
  const needle = b.geometry.getAttribute("lifeNeedle"), m = new THREE.Matrix4(), box = new THREE.Box3();
  const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), out: Crown[] = [];
  b.updateMatrixWorld(true);
  for (let i = 0; i < b.instanceCount; i++) {
    const g = b.getGeometryIdAt(i);
    if (needle.getX(b.getGeometryRangeAt(g)!.vertexStart) || b.userData.shrubs?.[i]) continue; // a shrub sheds too little to rake
    b.getMatrixAt(i, m).premultiply(b.matrixWorld).decompose(p, q, s);
    b.getBoundingBoxAt(g, box);
    out.push({ x: p.x, z: p.z, r: Math.max(1.5, ((box.max.x - box.min.x + box.max.z - box.min.z) / 4) * s.x) });
  }
  return out;
}

type Grid = { x0: number; z0: number; cell: number; w: number; h: number };
const lay = (box: THREE.Vector4, g: Grid) => box.set(g.x0, g.z0, 1 / (g.w * g.cell), 1 / (g.h * g.cell));
/** Upload a map to u. */
function upload(u: { value: THREE.DataTexture }, g: { w: number; h: number; data: Uint8Array }, format: THREE.PixelFormat) {
  const tex = new THREE.DataTexture(g.data, g.w, g.h, format);
  tex.magFilter = tex.minFilter = THREE.LinearFilter;
  tex.unpackAlignment = 1; // one-byte drift rows of any width
  tex.needsUpdate = true;
  u.value.dispose();
  u.value = tex;
}

export function leaves(st: Stage) {
  const ims: THREE.InstancedMesh[] = [];
  let forest: THREE.BatchedMesh | undefined;
  let piles: number[][] = [], trees: Crown[] = [], map: LeafMap | undefined, walls: Shelter | undefined, edges: Swept | undefined;
  let built = false, sweeping = false, loadingPiles = false;
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  // fallen leaves (litter.ts and leafPiles) only show in fall before lasting snow covers them; skip building textures and loading
  // pile glbs in winter, spring and summer so those seasons pay zero CPU/RAM/VRAM for them
  const fallOn = () => {
    const d = lookDate();
    return st.graphics().scenery && bare(d) > 0 && leavesLie(d, snowCover(d), lastingSnow());
  };
  const show = () => {
    const d = lookDate(), on = leafPiles(d, snowCover(d), lastingSnow());
    ims.forEach((im) => (im.count = 0));
    for (const [x, z, yaw, sx, sy, sz, k] of piles) {
      const im = ims[k];
      if (!im || !on) continue;
      im.setMatrixAt(im.count++, m.compose(p.set(x, st.y(x, z) + MAP_KINDS.grass.y - SINK, z), q.setFromAxisAngle(up, yaw), s.set(sx, sy, sz)));
    }
    ims.forEach((im) => (im.instanceMatrix.needsUpdate = true));
    st.redraw();
  };
  const place = () => ((piles = pileSpots(trees, map, walls, MAX_PILES, edges)), show());
  const buildMap = () => {
    if (map || !forest || !fallOn()) return;
    trees = broadleaf(forest).filter((t) => Math.max(Math.abs(t.x), Math.abs(t.z)) < REACH);
    if ((map = leafMap(trees))) upload(leafMapU, map, THREE.RGBAFormat), lay(leafBoxU.value, map);
    place();
  };
  onDressed((url, [b]) => {
    if (url !== "/models/_trees/batch.glb") return;
    (forest = b as THREE.BatchedMesh), (map = undefined);
    buildMap();
  });
  const banks = () => {
    const both = stacked([walls && { ...walls, data: walls.drift }, edges]);
    upload(banksMapU, both, THREE.RedFormat);
    // mipmapped: a 1 m band, sampled from afar, would break into dashes
    Object.assign(banksMapU.value, { minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true });
    driftInU.value.fromArray(both.places[0]);
    sweptInU.value.fromArray(both.places[1]);
    place();
  };
  // the drifts once, when a level and season first show leaves: a second or so over every exterior's triangles
  const drift = () => {
    if (walls || !built || !fallOn()) return;
    if (!(walls = shelter(st.scene.children.filter((o) => o.name === "exterior"), REACH))) return;
    lay(driftBoxU.value, walls);
    banks();
  };
  onBuilt(() => ((built = true), drift()));
  // the paths' windrows once, the same way
  const sweep = () => {
    if (sweeping || !fallOn()) return;
    sweeping = true;
    void mapLines.then(({ paths }) => {
      if (!(edges = swept(paths ?? []))) return;
      lay(sweptBoxU.value, edges);
      banks();
    });
  };
  const g = movers(st, "furniture", () => {});
  const loadPiles = () => {
    if (loadingPiles || !fallOn()) return;
    loadingPiles = true;
    // thousands: the middle tier (228 triangles) even on high, the lightest on low. shortcut: the tier of the level at load, kept
    // after a level change; swap them in a tier swap if it shows
    Promise.all(KINDS.map((k) => glbMesh(`/models/_props/${k}_${st.level() === "low" ? "lo" : "md"}.glb`))).then((got) => {
      for (const { geo, mat } of got) {
        mat.side = THREE.DoubleSide; // the leaves are single faces
        // dry leaves are matte: the trim's glossy white would wash them in sky blue
        Object.assign(mat as THREE.MeshStandardMaterial, { roughnessMap: null, metalnessMap: null, roughness: 0.85, metalness: 0 });
        // thin leaves let the daylight through: their shade glows a little, as bright as the litter round them on the unlit levels
        patch(mat, "pile", (sh) => {
          sh.uniforms.pileTint = groundTint;
          // and deep in the heap they lie dark and brown, in its shade and the ground's (the models are about 0.5 m tall)
          sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying float vPileY;")
            .replace("#include <begin_vertex>", "#include <begin_vertex>\nvPileY = position.y / 0.5;");
          sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nuniform vec3 pileTint;\nvarying float vPileY;")
            .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>
              if (lifeLitterHigh > 0.0) { // the ground's own leaves (litter.ts) laid over the heap from the side each face looks to
                vec3 n = abs(inverseTransformDirection(normal, viewMatrix));
                vec4 lf = lifeLeaves(n.y > 0.5 ? vLifeW.xz : n.x > n.z ? vLifeW.zy : vLifeW.xy, 0.97, 0.3);
                diffuseColor.rgb = mix(vec3(0.06, 0.04, 0.02), lf.rgb, lf.a);
              }
              diffuseColor.rgb *= mix(vec3(0.4, 0.3, 0.24), vec3(1.0), smoothstep(0.0, 0.85, vPileY));
              totalEmissiveRadiance += (0.35 - 0.25 * lifeLitterHigh) * diffuseColor.rgb * pileTint;`);
        });
        const im = (ims[ims.length] = fleet(geo, mat, MAX_PILES));
        im.receiveShadow = true;
        g.add(im);
      }
      show();
      setInterval(show, 60e3);
      onClock(show);
    });
  };
  for (const f of [buildMap, drift, sweep, loadPiles]) f(), st.onLevel(f), onClock(f);
}
