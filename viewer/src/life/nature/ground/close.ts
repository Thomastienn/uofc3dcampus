// What High's ground needs near the eye (grass.ts), made once it is first wanted: the relief picture and whose slabs lie where.
import * as THREE from "three";
import type { Stage } from "../../../stage";
import { paced } from "../../../paced";
import { mapLines } from "../../movers/lines";
import { frames } from "./frames";
import { relief, SIZE, STEEP } from "./relief";

const blank = new THREE.DataArrayTexture(new Uint8Array(16).fill(128), 1, 1, 4);
blank.needsUpdate = true;
const whole = (data: Uint32Array<ArrayBuffer>, w: number, h: number) => Object.assign(new THREE.DataTexture(data, w, h, THREE.RGBAIntegerFormat, THREE.UnsignedIntType), { internalFormat: "RGBA32UI" as const, needsUpdate: true });

export const closeUniforms = {
  lifeRelief: { value: blank as THREE.DataArrayTexture },
  lifeFrames: { value: whole(new Uint32Array(4), 1, 1) },
  lifeFrameBox: { value: new THREE.Vector4() },
  lifeFrameRoads: { value: 0 },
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

/** Give their graphics memory back; three uploads them again when High next draws. */
export const freeClose = () => (closeUniforms.lifeRelief.value.dispose(), closeUniforms.lifeFrames.value.dispose());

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
  void mapLines.then(async ({ laid }) => {
    const f = laid && (await paced(frames(laid), { hurry: true }, "ground frames"));
    if (!f) return;
    closeUniforms.lifeFrames.value = whole(f.data as Uint32Array<ArrayBuffer>, f.cols, f.high);
    closeUniforms.lifeFrameBox.value.set(f.x0, f.z0, f.cols, f.rows);
    closeUniforms.lifeFrameRoads.value = f.road;
    st.redraw();
  });
}
