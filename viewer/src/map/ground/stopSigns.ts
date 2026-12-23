// The faces of the bus stop signs: each stop's routes and number, drawn on a canvas.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { Stage } from "../../stage";
import { MAP_KINDS, type Marks } from "./osmGround";

/** sign faces: one canvas atlas (a cell per stop: routes and stop number) on one merged mesh, so 1 draw call for all. */
export function stopSigns({ renderer, part, y }: Stage, stops: Marks["stops"]) {
  const m = new THREE.Object3D();
  const CW = 64, CH = 80, COLS = 32;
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
  /** A terminal's post (models/_props/props_transit.py): black route on white over the stop number, front and back. */
  const post = (s: Marks["stops"][number], cx: number, cy: number, routes: string[]) => {
    c.fillStyle = "#f6f6f3";
    c.fillRect(cx, cy, CW, CH);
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
    return [0, Math.PI].flatMap((a) => [plane(0.51, 0.56, cx, cy, 53).translate(0, 3.63, 0.055), plane(0.27, 0.36, cx, cy + 54, CH - 54).translate(0, 3, 0.055)]
      .map((g) => g.rotateY(a).applyMatrix4(m.matrix)));
  };
  const faces = stops.flatMap((s, i) => {
    const [cx, cy] = [(i % COLS) * CW, Math.floor(i / COLS) * CH], routes = s.routes?.split(", ") ?? [];
    if (s.post) return post(s, cx, cy, routes);
    c.fillStyle = "#1f5fae";
    c.fillRect(cx, cy, CW, CH);
    c.fillStyle = "#fff";
    c.fillRect(cx, cy, CW, 14);
    c.fillStyle = "#1f5fae";
    c.font = "bold 11px system-ui";
    c.fillText("BUS", cx + CW / 2, cy + 7.5);
    c.fillStyle = "#fff";
    const rows = Array.from({ length: Math.ceil(routes.length / 3) }, (_, k) => routes.slice(3 * k, 3 * k + 3).join(" ")).slice(0, 3);
    c.font = `bold ${rows.length > 2 ? 13 : 17}px system-ui`;
    rows.forEach((r, k) => c.fillText(r, cx + CW / 2, cy + 40 + (k - (rows.length - 1) / 2) * (rows.length > 2 ? 14 : 18), CW - 6));
    c.font = "bold 11px system-ui";
    if (s.ref) c.fillText(`#${s.ref}`, cx + CW / 2, cy + CH - 8, CW - 6);
    const g = plane(0.43, 0.53, cx, cy, CH);
    stand(s);
    // in front of the plate: the pole sign's (z 0.06, 0.04 thick), or the shelter's sign moved to (2.4, 0.3)
    return g.translate(s.shelter ? 2.4 : 0, 2.55, (s.shelter ? 0.3 : 0) + 0.085).applyMatrix4(m.matrix);
  });
  if (faces.length) {
    const tex = new THREE.CanvasTexture(atlas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy(); // signs are seen at a slant
    tex.onUpdate = () => (atlas.width = atlas.height = 0); // free CPU canvas once uploaded
    part("stops").add(new THREE.Mesh(mergeGeometries(faces), new THREE.MeshLambertMaterial({ map: tex })));
    for (const f of faces) f.dispose();
  }
}
