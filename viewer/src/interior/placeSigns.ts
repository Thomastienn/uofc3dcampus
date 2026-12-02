// Name boards of the places (placeProps.ts): the place's name on a ground in its brand's main colour where one is listed.
// Text only, no logos. All boards are one mesh with one atlas, so they cost one draw call: the atlas is a one-byte text mask
// (a quarter of an RGBA canvas each), the ground colour a vertex colour.
import * as THREE from "three";
import type { SignProp } from "../../../schema/floorplan";

const SIGN_H = 0.36; // m
const PX = 64; // atlas pixels over a board's height
const GAP = 4; // between boards, so mipmaps do not bleed one name into the next
export const ATLAS_W = 2048;

const BRANDS: [RegExp, string][] = [
  [/carl/i, "#b3122a"], [/^a&w/i, "#c75b12"], [/tim hortons/i, "#a20a29"], [/starbucks/i, "#00704a"], [/subway/i, "#00703c"],
  [/dairy queen/i, "#c8102e"], [/domino/i, "#006491"], [/opa/i, "#1c5aa6"], [/jugo/i, "#4a7f24"], [/good earth/i, "#4f5b2a"],
  [/^bmo/i, "#0075be"], [/^rbc/i, "#005daa"], [/^cibc/i, "#8b1d41"], [/^scotia/i, "#c4122f"], [/^td /i, "#2a7a2a"],
];
const KINDS: Record<string, string> = { food: "#7a432b", cafe: "#4a3326", shop: "#2f4858", atm: "#34383b", gym: "#54585a", service: "#54585a" };

/** Where each board of the given widths (m) goes in the atlas: [x, y, width] px, packed in rows; and the atlas height. */
export function packSigns(widths: number[]) {
  let x = 0, y = 0;
  const at = widths.map((w) => {
    const px = Math.min(ATLAS_W, Math.round((PX * w) / SIGN_H));
    if (x + px > ATLAS_W) (x = 0), (y += PX + GAP);
    const r = [x, y, px];
    x += px + GAP;
    return r;
  });
  return { at, height: y + PX, rowPx: PX };
}

const CORNERS = [[-0.5, 0], [0.5, 0], [0.5, 1], [-0.5, 1]]; // of a board standing on its bottom edge

/** One mesh of all the boards. `place(lift)`: put board i at its floor height lift(i), or leave it out when null. */
export function signBoards(signs: SignProp[]) {
  const { at, height } = packSigns(signs.map((s) => s.w));
  const canvas = Object.assign(document.createElement("canvas"), { width: ATLAS_W, height });
  const g = canvas.getContext("2d")!;
  g.fillStyle = "#000000";
  g.fillRect(0, 0, ATLAS_W, height);
  g.fillStyle = "#ffffff";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = "600 38px system-ui, sans-serif";
  const uv: number[] = [], col: number[] = [], index: number[] = [];
  signs.forEach((s, i) => {
    const [x, y, w] = at[i];
    g.fillText(s.text, x + w / 2, y + PX / 2, w - 12); // a long name is squeezed to fit
    const u0 = x / ATLAS_W, u1 = (x + w) / ATLAS_W, v0 = 1 - (y + PX) / height, v1 = 1 - y / height;
    uv.push(u0, v0, u1, v0, u1, v1, u0, v1);
    const c = new THREE.Color(BRANDS.find(([r]) => r.test(s.text))?.[1] ?? KINDS[s.place] ?? KINDS.service);
    for (let k = 0; k < 4; k++) col.push(c.r, c.g, c.b);
    index.push(...[0, 1, 2, 0, 2, 3].map((k) => 4 * i + k));
  });
  const geo = new THREE.BufferGeometry();
  const pos = new THREE.BufferAttribute(new Float32Array(12 * signs.length), 3);
  geo.setAttribute("position", pos);
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(index);
  const map = new THREE.CanvasTexture(canvas);
  map.format = THREE.RedFormat;
  map.anisotropy = 4;
  const material = new THREE.MeshBasicMaterial({ map, vertexColors: true });
  // the map is the text mask: white letters over the vertex colour
  material.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace("#include <color_fragment>", "diffuseColor.rgb = mix( vColor.rgb, vec3( 1.0 ), diffuseColor.r );");
  };
  const mesh = new THREE.Mesh(geo, material);
  mesh.name = "signs";
  mesh.frustumCulled = false; // spread over the campus, a few hundred triangles
  const v = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  return {
    mesh,
    place(lift: (i: number) => number | null) {
      signs.forEach((s, i) => {
        const y = lift(i);
        CORNERS.forEach(([a, b], k) => {
          if (y !== null) v.set(a * s.w, b * SIGN_H, 0).applyAxisAngle(up, s.rot);
          pos.setXYZ(4 * i + k, ...(y === null ? ([0, 0, 0] as const) : ([s.x + v.x, y + s.y + v.y, s.z + v.z] as const))); // left out: a point
        });
      });
      pos.needsUpdate = true;
    },
  };
}
