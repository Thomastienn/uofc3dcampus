// The kerbs (kerb/shape.ts, baked into bin/kerbs.bin) on High, near the eye only, with the asphalt that rounds the
// junctions' corners. While they show, the paths' ends that lie over the asphalt do not: a path stops at its kerb.
import * as THREE from "three";
import { readBin, type Part } from "../../../bin";
import { fragDecl, world } from "../../../life/glsl";
import { patch, surface } from "../../../life/hooks";
import { mesh } from "../../../mesh";
import type { Stage } from "../../../stage";
import { FOOT, WAVE } from "./shape";

/** Per square: its middle, its stones, its bank; and the corners' asphalt. */
export interface KerbsHead { squares: { at: number[]; parts: Part[] }[]; corners: Part[] }
const FAR = 330; // m from a square's middle to the eye past which a kerb is under a pixel or two
const STONES = 4; // to a wave: 3 m each

/** Concrete: each stone its own tone, a joint between, grey at the foot, dark where it meets the pan; red or yellow where painted. */
function concrete() {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true });
  patch(m, "kerb", (s) => {
    world(s);
    s.fragmentShader = s.fragmentShader.replace("vec3 lifeBase = ", "vec3 kbK = vColor.rgb;\ndiffuseColor.rgb = vec3(0.4, 0.385, 0.355);\nvec3 lifeBase = "); // the vertex colours are facts, not a colour
    fragDecl(s, "float kbV(vec2 p) { vec2 c = floor(p), f = fract(p); f *= f * (3.0 - 2.0 * f); return mix(mix(lifeTileHash(c), lifeTileHash(c + vec2(1.0, 0.0)), f.x), mix(lifeTileHash(c + vec2(0.0, 1.0)), lifeTileHash(c + 1.0), f.x), f.y) - 0.5; }");
    s.fragmentShader = s.fragmentShader.replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
    {
      float px = sqrt(length(dFdx(vLifeW)) * length(dFdy(vLifeW))), q = kbK.g * ${STONES}.0, m = ${(WAVE / STONES).toFixed(1)};
      vec2 p = vec2(kbK.g * ${WAVE}.0 + 7.3 * floor(q), kbK.b * 0.5); // along and across: a face's grain does not smear
      float pan = 1.0 - smoothstep(${FOOT} - 0.02, ${FOOT} + 0.02, kbK.b), wq = fwidth(q) + 1e-5;
      vec3 c = diffuseColor.rgb;
      float red = smoothstep(0.55, 0.9, kbK.r), yellow = smoothstep(0.45, 0.1, kbK.r);
      c *= 0.9 + 0.2 * lifeTileHash(vec2(floor(q), floor(dot(vLifeW.xz, vec2(0.013, 0.017))))); // stone by stone
      c *= 1.0 + 0.5 * lifeN(p / 3.1).r - 0.25;
      if (px < 0.03) c *= 1.0 + (0.3 * kbV(p * 60.0) + 0.22 * kbV(p * 17.0)) * smoothstep(0.03, 0.008, px);
      vec3 paint = mix(vec3(0.42, 0.09, 0.06), vec3(0.66, 0.42, 0.07), yellow);
      c = mix(c, paint * (0.85 + 0.5 * lifeN(p / 1.7).g), max(red, yellow) * (1.0 - pan) * smoothstep(0.2, 0.42, lifeN(p * 1.3).r + 0.15));
      float foot = (kbK.b - ${FOOT}) / (fwidth(kbK.b) + 1e-5);
      c *= mix(1.0, 0.8, pan) * (1.0 - 0.3 * (1.0 - pan) * smoothstep(0.85, ${FOOT}, kbK.b)); // splashed
      c *= 1.0 - 0.6 * max(smoothstep(0.09, 0.0, abs(kbK.b - ${FOOT} + 0.03)), smoothstep(0.1, 0.0, kbK.b)); // the gutter's dirt, the seam with the asphalt
      float joint = (abs(fract(q + 0.5) - 0.5) * m - 0.004) / m;
      c *= 1.0 - 0.6 * (1.0 - smoothstep(0.0, wq, joint)) * smoothstep(0.05, 0.015, wq);
      diffuseColor.rgb = c;
      #ifdef LIFE_SNOW
      lifeSnowK *= mix(1.0, mix(0.1, 0.65, lifeSnowPaved), pan); // the pan is plowed with the road
      #endif
    }`);
  });
  return surface(m);
}

export const kerbsShow = (st: Stage) => st.level() === "high" && st.graphics().scenery; // 0.7 to 1.1 ms on Medium, on an Iris Xe
/** mouths: the paths' ends over the asphalt, as the lower levels draw them. */
export async function kerbs(st: Stage, mouths: THREE.Object3D[]) {
  const group = Object.assign(new THREE.Group(), { name: "kerbs" });
  const shown = () => kerbsShow(st);
  let asked = false;
  const load = async () => {
    const { buf, body, head } = await readBin<KerbsHead>("/bin/kerbs.bin"), mat = concrete();
    for (const { at, parts } of head.squares) {
      const lod = new THREE.LOD(), near = new THREE.Group();
      lod.position.fromArray(at);
      for (const p of parts) {
        const o = mesh(buf, body, { ...p, o: p.o.map((v, i) => v - at[i]) }, true) as THREE.Mesh;
        if (p.name === "stone") o.material = mat;
        near.add(o);
      }
      lod.addLevel(near, 0).addLevel(new THREE.Object3D(), FAR);
      group.add(lod);
    }
    for (const p of head.corners) group.add(mesh(buf, body, p, true));
    st.ground.add(group);
  };
  const set = async () => {
    if (shown() && !asked) (asked = true), await load().catch((e) => ((asked = false), console.warn("no kerbs", e)));
    if (!shown() && group.children.length) { // give the graphics memory back; High reads the file again
      group.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
      group.clear();
      asked = false;
    }
    group.visible = shown();
    for (const m of mouths) m.visible = !group.visible || !group.children.length;
    st.redraw();
  };
  st.onLevel(set);
  await set();
}
