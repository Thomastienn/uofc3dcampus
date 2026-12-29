// The Engineering hall as one object in world metres: draws on a few meshes, shaded like the plan's own surfaces.
import * as THREE from "three";
import { court } from "./court";
import { galleries } from "./galleries";
import { Parts } from "./parts";
import { roof } from "./roof";
import { seats } from "./seats";
import { FOOT_FLOOR } from "./plan";
import { bandText, eastFace, northWall, northWest } from "./walls";
import { flights, west } from "./west";

/** `level`: height of the floor being walked above floor 01, so the hall keeps its absolute heights. `furnished`: with its seats. */
export function buildHall(level: number, furnished = true) {
  const s = new Parts(), g = new Parts(), under = new Parts(), up = [4, 8].map(() => new Parts());
  court(s, g, under);
  northWall(s, under);
  northWest(s, g);
  eastFace(s, g, under);
  galleries(s, g, level);
  roof(s, g);
  west(s);
  up.forEach((p, i) => flights(p, 4 * (i + 1)));
  const group = new THREE.Group();
  group.position.y = -level;
  const solid = (p: Parts) => p.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  // what a floor draws itself once it is there
  const standIn: [string, THREE.Mesh][] = [[FOOT_FLOOR, solid(under)], ["ENG/F02", solid(up[0])], ["ENG/F03", solid(up[1])]];
  group.add(
    solid(s), ...standIn.map(([, m]) => m),
    g.mesh(new THREE.MeshBasicMaterial({ color: 0xa9cdd2, transparent: true, opacity: 0.26, depthWrite: false, side: THREE.DoubleSide })),
    ...furnished ? [seats()] : [], bandText(),
  );
  return {
    group,
    /** The floors drawn with it. */
    among(floors: Set<string>) { for (const [id, m] of standIn) m.visible = !floors.has(id); },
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
