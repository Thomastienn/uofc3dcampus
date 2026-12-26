// What High's ground needs near the eye (grass.ts), made once it is first wanted: the relief picture and the paths' axes.
import * as THREE from "three";
import type { Stage } from "../../../stage";
import { paced } from "../../../paced";
import { mapLines } from "../../movers/lines";
import { frames } from "./frames";
import { relief, SIZE, STEEP } from "./relief";

const blank = new THREE.DataArrayTexture(new Uint8Array(16).fill(128), 1, 1, 4);
blank.needsUpdate = true;
const whole = (data: Uint32Array<ArrayBuffer>, w: number, h: number) => Object.assign(new THREE.DataTexture(data, w, h, THREE.RedIntegerFormat, THREE.UnsignedIntType), { internalFormat: "R32UI" as const, needsUpdate: true });

export const closeUniforms = {
  lifeRelief: { value: blank as THREE.DataArrayTexture },
  lifeFrames: { value: whole(new Uint32Array(1), 1, 1) },
  lifeFrameBox: { value: new THREE.Vector4() },
};
/** cfSatSoft(p, sharp): the aerial round p without its detail, blurred over some 6 m; sharp where the campus one ends. */
export const RELIEF_GLSL = `
uniform sampler2DArray lifeRelief;
const float lifeSteep = ${(2 * STEEP).toFixed(1)};
vec3 cfSatSoft(vec2 p, vec3 sharp) {
  vec2 uv = (p - cfSatCoreBounds.xy) / cfSatCoreBounds.zw;
  float k = cfSatCoreOn * cfSatEdge(uv);
  return k > 0.0 ? mix(sharp, textureLod(cfSatCore, uv, 4.0).rgb, k) : sharp;
}`;

let asked = false;
export function loadClose(st: Stage) {
  if (asked) return;
  asked = true;
  void paced(relief(), { hurry: true }, "ground relief").then((data) => {
    const t = new THREE.DataArrayTexture(data, SIZE, SIZE, 4);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.magFilter = THREE.LinearFilter;
    t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true;
    t.anisotropy = Math.min(8, st.renderer.capabilities.getMaxAnisotropy());
    t.needsUpdate = true;
    closeUniforms.lifeRelief.value = t;
    st.redraw();
  });
  void mapLines.then(({ paths }) => {
    const f = frames(paths ?? []);
    if (!f) return;
    closeUniforms.lifeFrames.value = whole(f.data as Uint32Array<ArrayBuffer>, f.w, f.h + f.rows);
    closeUniforms.lifeFrameBox.value.set(f.x0, f.z0, f.w, f.h);
    st.redraw();
  });
}
