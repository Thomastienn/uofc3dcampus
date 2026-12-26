// The faces of the bus stop signs: each stop's routes and number, drawn on a canvas.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Stage } from "../../stage";
import { MAP_KINDS, type Marks } from "./osmGround";

const NAVY = "#1c2450", WHITE = "#f6f6f3", INK = "#15171a";

/** m: how far the writing lies in front of a sign, more than Very low's stops may be off (fills/shapes.ts SIGN). */
const CLEAR = 0.007;

/** sign faces, into `signs`: one canvas atlas (a cell per stop: routes and stop number) on one merged mesh, so 1 draw call for all. */
export function stopSigns({ renderer, y }: Stage, stops: Marks["stops"], signs: THREE.Object3D) {
  const m = new THREE.Object3D();
  const CW = 64, CH = 128, COLS = 32, POST_H = 80;
  const atlas = document.createElement("canvas");
  atlas.width = CW * COLS;
  atlas.height = CH * Math.ceil(stops.length / COLS);
  const c = atlas.getContext("2d")!;
  c.textAlign = "center";
  c.textBaseline = "middle";
  /** A w by h plane showing the atlas from cx, cy, one cell wide and ch high. CanvasTexture flips y, so v = 1 is the canvas top. */
  const plane = (w: number, h: number, cx: number, cy: number, ch: number) => {
    const g = new THREE.PlaneGeometry(w, h), uv = g.attributes.uv;
    for (let k = 0; k < uv.count; k++)
      uv.setXY(k, (cx + uv.getX(k) * CW) / atlas.width, 1 - (cy + (1 - uv.getY(k)) * ch) / atlas.height);
    return g;
  };
  const stand = (s: Marks["stops"][number]) => {
    m.position.set(s.x, y(s.x, s.z) + (s.y ?? MAP_KINDS.path.y), s.z);
    m.rotation.y = s.turn;
    m.updateMatrix();
  };
  const disc = (x: number, y: number, r: number) => (c.beginPath(), c.arc(x, y, r, 0, 7), c.fill());
  /** A terminal's post (models/_props/props_transit.py): black route on white over the stop number, front and back. */
  const post = (s: Marks["stops"][number], cx: number, cy: number, routes: string[]) => {
    c.fillStyle = "#f6f6f3";
    c.fillRect(cx, cy, CW, POST_H);
    c.fillStyle = "#15171a";
    c.font = `bold ${routes.length > 1 ? 22 : 34}px system-ui`;
    const names = routes.map((r) => (r === "303" ? "MO" : r)); // MAX Orange's code on its signs in the bus loop
    names.forEach((r, k) => c.fillText(r, cx + CW / 2, cy + 27 + (k - (names.length - 1) / 2) * 24, CW - 8));
    c.fillStyle = "#1f3f77";
    c.fillRect(cx + 4, cy + 57, CW - 8, 10);
    c.fillStyle = "#15171a";
    c.font = "bold 11px system-ui";
    if (s.ref) c.fillText(s.ref, cx + CW / 2, cy + 74, CW - 8);
    stand(s);
    return [0, Math.PI].flatMap((a) => [plane(0.51, 0.56, cx, cy, 53).translate(0, 3.63, 0.05 + CLEAR), plane(0.27, 0.36, cx, cy + 54, POST_H - 54).translate(0, 3, 0.05 + CLEAR)]
      .map((g) => g.rotateY(a).applyMatrix4(m.matrix)));
  };
  const faces = stops.flatMap((s, i) => {
    const [cx, cy] = [(i % COLS) * CW, Math.floor(i / COLS) * CH], routes = s.routes?.split(", ") ?? [];
    if (s.post) return post(s, cx, cy, routes);
    // the City's stop plate: a ringed bus on navy, the routes on white, the stop number on navy
    c.fillStyle = NAVY;
    c.fillRect(cx, cy, CW, CH);
    c.fillStyle = WHITE;
    c.fillRect(cx, cy + 60, CW, 50);
    disc(cx + CW / 2, cy + 30, 26);
    c.fillStyle = NAVY;
    disc(cx + CW / 2, cy + 30, 24);
    c.fillStyle = WHITE;
    disc(cx + CW / 2, cy + 30, 22);
    c.fillStyle = NAVY;
    for (const [x, y, w, h] of [[19, 15, 26, 27], [21, 42, 5, 4], [38, 42, 5, 4], [16, 21, 2, 8], [46, 21, 2, 8]]) c.fillRect(cx + x, cy + y, w, h); // body, wheels, mirrors
    c.fillStyle = WHITE;
    for (const [x, y, w, h] of [[21, 20, 22, 11], [21, 36, 4, 3], [39, 36, 4, 3]]) c.fillRect(cx + x, cy + y, w, h); // windscreen, lamps
    c.fillStyle = INK;
    const rows = Array.from({ length: Math.ceil(routes.length / 3) }, (_, k) => routes.slice(3 * k, 3 * k + 3).join(" ")).slice(0, 3);
    c.font = `bold ${rows.length > 2 ? 13 : 17}px system-ui`;
    rows.forEach((r, k) => c.fillText(r, cx + CW / 2, cy + 86 + (k - (rows.length - 1) / 2) * (rows.length > 2 ? 15 : 20), CW - 6));
    c.fillStyle = WHITE;
    c.font = "bold 12px system-ui";
    if (s.ref) c.fillText(s.ref, cx + CW / 2, cy + CH - 8, CW - 6);
    const g = plane(0.31, 0.62, cx, cy, CH);
    stand(s);
    // in front of the plate: the pole sign's (z 0.06, 0.04 thick), or the shelter's sign moved to (2.4, 0.3)
    return g.translate(s.shelter ? 2.4 : 0, 2.5, (s.shelter ? 0.3 : 0) + 0.08 + CLEAR).applyMatrix4(m.matrix);
  });
  if (faces.length) {
    const tex = new THREE.CanvasTexture(atlas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy(); // signs are seen at a slant
    tex.onUpdate = () => (atlas.width = atlas.height = 0); // free CPU canvas once uploaded
    signs.add(new THREE.Mesh(mergeGeometries(faces), new THREE.MeshLambertMaterial({ map: tex })));
    for (const f of faces) f.dispose();
  }
}
