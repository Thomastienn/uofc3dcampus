// The OpenStreetMap layer on the map: every line and point of it (elements.ts), drawn over the 3D view so buildings never hide
// them, and the marked one. A tap lists all there is at that spot (main.ts pick calls click).
import * as THREE from "three";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { LineSegments2 } from "three/addons/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/addons/lines/LineSegmentsGeometry.js";
import { groundAt } from "../dev/groundAt.ts";
import type { Stage } from "../stage";
import { ui } from "../ui/store.ts";
import { along, at, shapeOf } from "./elements.ts";
import { osm, type OsmPick } from "./live.ts";

/** Violet: no other layer, route (orange) or position (blue) has it, and it reads on grass, snow, roofs and at night. */
const COLOR = 0x9333ea;
/** A tap reaches this far (px), at most this far on the ground (m): far out, a finger covers half of campus. */
const REACH_PX = 22, REACH_M = 15;
/** Lines follow the hills at this step (m), this far over the ground. */
const STEP = 15, LIFT = 0.3;

const dot = () => {
  const c = document.createElement("canvas"), g = c.getContext("2d")!;
  c.width = c.height = 32;
  for (const [r, color] of [[15, "#fff"], [10, "#9333ea"]] as const) (g.fillStyle = color), g.beginPath(), g.arc(16, 16, r, 0, 7), g.fill();
  return new THREE.CanvasTexture(c);
};

/** look: frame a spot, `size` m across. */
export function osmLayer(st: Stage, look: (at: THREE.Vector3, size: number) => void) {
  const group = new THREE.Group(), all = new THREE.Group(), mark = new THREE.Group();
  group.name = "osm";
  group.add(all, mark);
  st.scene.add(group);
  let on = false, shown: OsmPick | null = null;
  // made when first drawn: the layer is off for most visits
  let mats: { thin: THREE.LineBasicMaterial; thick: LineMaterial; dots: THREE.PointsMaterial; big: THREE.PointsMaterial } | null = null;
  const materials = () => (mats ??= (() => {
    const map = dot(), line = { color: COLOR, depthTest: false, depthWrite: false, transparent: true, toneMapped: false };
    const points = { map, sizeAttenuation: false, depthTest: false, depthWrite: false, transparent: true, toneMapped: false };
    // 50,000 segments: as LineMaterial's wide ones they cost a weak GPU more than all of campus, as the GPU's own 1 px lines next to nothing
    return { thin: new THREE.LineBasicMaterial(line), thick: new LineMaterial({ ...line, linewidth: 5 }),
      dots: new THREE.PointsMaterial({ ...points, size: 8 }), big: new THREE.PointsMaterial({ ...points, size: 20 }) };
  })());

  const up = (x: number, z: number) => [x, st.y(x, z) + LIFT, z];
  function draw(to: THREE.Group, points: [number, number][], lines: number[][], line: LineMaterial | THREE.LineBasicMaterial, point: THREE.PointsMaterial, order: number) {
    const seg = lines.flatMap((l) => along(l, STEP).flatMap(([x, z], i, all) => (i ? [...up(...all[i - 1]), ...up(x, z)] : [])));
    if (seg.length) to.add(line instanceof LineMaterial ? new LineSegments2(new LineSegmentsGeometry().setPositions(seg), line)
      : new THREE.LineSegments(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(seg, 3)), line));
    if (points.length) to.add(new THREE.Points(new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(points.flatMap((p) => up(...p)), 3)), point));
    for (const o of to.children) o.renderOrder = order;
  }
  const clear = (g: THREE.Group) => (g.children.forEach((o) => (o as THREE.Points).geometry.dispose()), g.clear());

  /** Marks what the card shows: the element opened last, or the tapped spot. One opened from another is brought into view. */
  function showPick(pick: OsmPick | null) {
    clear(mark);
    const { data } = osm.get(), top = pick?.open.at(-1);
    materials().thin.opacity = top ? 0.3 : 1; // the marked one stands out
    if (!pick || !data) return;
    const { at: points, lines } = top ? shapeOf(data, top) : { at: [[pick.x, pick.z] as [number, number]], lines: [] };
    draw(mark, points, lines, materials().thick, materials().big, 10);
    if (!pick.open[1] || pick.open.length <= (shown?.open.length ?? 0)) return;
    const box = new THREE.Box3().setFromPoints([...points, ...lines.flatMap((l) => along(l, Infinity))].map((p) => new THREE.Vector3(...up(...p))));
    const v = box.getCenter(new THREE.Vector3()).project(st.camera);
    if (v.z < 1 && Math.abs(v.x) < 0.8 && Math.abs(v.y) < 0.8) return;
    const size = box.getSize(v);
    look(box.getCenter(new THREE.Vector3()), Math.min(1500, Math.max(120, Math.max(size.x, size.z) * 1.4)));
  }
  function sync() {
    const s = ui.get(), { data, pick } = osm.get();
    if (s.layers.osm !== on) {
      on = s.layers.osm;
      if (on) void osm.load();
      else osm.close();
    }
    const visible = on && !s.explore && s.walk?.view !== "walk"; // at eye level the lines would show through every wall
    if (on && data && !all.children.length) {
      draw(all, data.elements.flatMap((e) => (e.at ? [e.at] : [])), data.elements.flatMap((e) => e.lines ?? []), materials().thin, materials().dots, 9);
      // far out, full dots would cover the campus
      for (const o of all.children) if (o instanceof THREE.Points) o.onBeforeRender = () => (o.material.size = Math.max(3, Math.min(8, 2400 / st.camera.position.y)));
      st.redraw();
    }
    if (pick !== shown) (showPick(pick), (shown = pick), st.redraw());
    if (group.visible !== visible) (group.visible = visible), st.redraw();
  }
  ui.subscribe(sync);
  osm.subscribe(sync);

  /** Opens all there is at a point of the screen; false: OSM has nothing there. */
  function pickAt(clientX: number, clientY: number): boolean {
    const { data } = osm.get(), ground = (x: number) => groundAt({ clientX: x, clientY } as MouseEvent, st.renderer.domElement, st.camera, st.y);
    const p = on && data && ground(clientX), side = p && ground(clientX + REACH_PX);
    const here = p ? at(data!, p.x, p.z, side ? Math.min(REACH_M, side.distanceTo(p)) : REACH_M) : [];
    if (p && here.length) osm.spot(p.x, p.z, here);
    else osm.close();
    return here.length > 0;
  }
  osm.middle = () => {
    const i = ui.get().insets;
    pickAt((i.left + innerWidth) / 2, (i.top + innerHeight - i.bottom) / 2);
  };
  return {
    /** taken: the click was on a tag, whose card opens instead. */
    click: (e: MouseEvent, taken: boolean) => (taken ? (osm.close(), false) : pickAt(e.clientX, e.clientY)),
  };
}
