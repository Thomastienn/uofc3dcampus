// Plowed snow: windrows down the kerbs and heaps at the parking lots' corners (map/ground/snowbanks.ts places them), shown while
// snow lies and as high as it is deep. One mesh, one draw call, built the first time snow shows; heights move on the CPU only
// when the date or the level changes.
import * as THREE from "three";
import { bankMesh, mapBanks, type Banks } from "../../map/ground/snowbanks";
import { NO_AO } from "../../post";
import type { Stage } from "../../stage";
import { SNOWBANKS } from "../../ultra/replaced";
import { onClock, surface } from "../hooks";
import { SNOW, snowU } from "./snow";

function build(st: Stage, b: Banks) {
  const { pos, lift, index } = bankMesh(b, st.y);
  const xyz = new THREE.BufferAttribute(new Float32Array(pos), 3);
  const g = new THREE.BufferGeometry().setAttribute("position", xyz).setIndex(index);
  const [r, gr, bl] = SNOW.slice(5, -1).split(",").map(Number);
  // the banks' sides are snow greyed by road grit and exhaust; snow.ts whitens their tops again as fresh snow falls
  const mesh = new THREE.Mesh(g, surface(new THREE.MeshLambertMaterial({ color: new THREE.Color(r * 0.8, gr * 0.78, bl * 0.74) })));
  mesh.receiveShadow = true;
  mesh.layers.set(NO_AO); // low kerb snowbanks cast no shadow and need no half-res 5 m GTAO: skip 145k tris in AO depth pass
  mesh.matrixAutoUpdate = false;
  mesh.name = SNOWBANKS;
  st.ground.add(mesh);
  /** Raise the banks to k (0..1) of their full height. */
  return (k: number) => {
    for (let i = 0; i < lift.length; i++) xyz.setY(i, pos[i * 3 + 1] + lift[i] * k);
    xyz.needsUpdate = true;
    g.computeVertexNormals();
    g.computeBoundingSphere();
    return mesh;
  };
}

export function banks(st: Stage) {
  void mapBanks.then((b) => {
    let raise: ((k: number) => THREE.Mesh) | undefined, mesh: THREE.Mesh | undefined, k = -1;
    const set = () => {
      if (mesh) mesh.visible = snowU.value > 0;
      const nk = Math.sqrt(snowU.value); // banks build up early in the season: thin cover already means plowing
      if (!snowU.value || nk === k) return;
      k = nk;
      mesh = (raise ??= build(st, b))(k);
      mesh.visible = true;
      st.redraw();
    };
    set();
    st.onLevel(set); // snow.ts registered first, so snowU is already current here
    onClock(set);
  });
}
