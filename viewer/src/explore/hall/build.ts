// The Engineering hall as one object in world metres: draws on a few meshes, shaded like the plan's own surfaces.
import * as THREE from "three";
import { court } from "./court";
import { galleries } from "./galleries";
import { Parts } from "./parts";
import { roof } from "./roof";
import { seats } from "./seats";
import { bandText, eastFace, northWall, northWest } from "./walls";
import { west } from "./west";

/** `level`: height of the floor being walked above floor 01, so the hall keeps its absolute heights. */
export function buildHall(level: number) {
  const s = new Parts(), g = new Parts();
  court(s, g);
  northWall(s);
  northWest(s, g);
  eastFace(s, g);
  galleries(s, g, level);
  roof(s, g);
  west(s);
  const group = new THREE.Group();
  group.position.y = -level;
  group.add(
    s.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })),
    g.mesh(new THREE.MeshBasicMaterial({ color: 0xa9cdd2, transparent: true, opacity: 0.26, depthWrite: false, side: THREE.DoubleSide })),
    seats(), bandText(),
  );
  return {
    group,
    dispose() {
      group.removeFromParent();
      group.traverse((o) => {
        if (!(o instanceof THREE.Mesh)) return;
        o.geometry.dispose();
        o.material.map?.dispose();
        o.material.dispose();
      });
    },
  };
}
