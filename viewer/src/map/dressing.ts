import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { readBin, type Part } from "../bin";
import type { Tags } from "../campus/tags";
import { loadGlb } from "../campus/exterior";
import { cell } from "../geometry";
import { addAll, mesh } from "../mesh";
import type { Stage } from "../stage";
import type { PoiRef } from "../ui/store";
import type { Marks } from "./osmGround";
import { lotRef, searchable, stationRef, stopRef } from "./poi";

/** OpenStreetMap ground under the plans (grass, roads, water...), its trees, bus stops and street furniture,
 *  instanced per map square. `add`: the places search finds. */
export async function loadMap(st: Stage, tags: Tags, add: (places: PoiRef[]) => void) {
  const { renderer, ground, redraw } = st;
  const { buf, head, body } = await readBin<{ ground: Part[]; trees: number[]; marks: Marks; props?: Record<string, number[]> }>("/bin/osm.bin");
  addAll(ground, head.ground.map((p) => mesh(buf, body, p)));
  const paint = (g: THREE.BufferGeometry, hex: number) => {
    const c = new THREE.Color(hex);
    return g.setAttribute("color", new THREE.Float32BufferAttribute(Array.from({ length: g.attributes.position.count }, () => [c.r, c.g, c.b]).flat(), 3));
  };
  const tree = mergeGeometries([
    paint(new THREE.ConeGeometry(2.6, 6, 6).translate(0, 5, 0), 0x5f8f4e),
    paint(new THREE.CylinderGeometry(0.25, 0.3, 2.2, 5).translate(0, 1.1, 0), 0x7a5c43),
  ]);
  const m = new THREE.Object3D();
  /** One instanced mesh per CELL-metre square, each with its own bounding sphere, so the camera culls the squares it cannot see. */
  const instance = (geo: THREE.BufferGeometry, mat: THREE.Material, at: { x: number; z: number; turn: number; size?: number }[]) => {
    const cells = new Map<string, typeof at>();
    for (const a of at) {
      const k = cell(a.x, a.z);
      if (!cells.has(k)) cells.set(k, []);
      cells.get(k)!.push(a);
    }
    for (const list of cells.values()) {
      const im = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach(({ x, z, turn, size = 1 }, i) => {
        m.position.set(x, st.y(x, z) - 0.5, z);
        m.rotation.y = turn;
        m.scale.setScalar(size);
        m.updateMatrix();
        im.setMatrixAt(i, m.matrix);
      });
      im.computeBoundingSphere();
      im.castShadow = true;
      ground.add(im);
    }
  };
  instance(tree, new THREE.MeshLambertMaterial({ vertexColors: true }), Array.from({ length: head.trees.length / 2 }, (_, i) => {
    const [x, z] = [head.trees[2 * i], head.trees[2 * i + 1]];
    const r = Math.abs(Math.sin(x * 12.9898 + z * 78.233)); // stable per tree: size and turn
    return { x, z, turn: r * 6.28, size: 0.75 + r * 0.6 };
  }));
  // bus stops face the road (local +z): a glass shelter with its sign where OSM has shelter=yes (a bench in it where bench=yes), a pole sign elsewhere
  const sign = () => [
    paint(new THREE.CylinderGeometry(0.04, 0.04, 2.8, 6).translate(0, 1.4, 0), 0x6b6f75),
    paint(new THREE.BoxGeometry(0.45, 0.55, 0.04).translate(0, 2.55, 0.06), 0x1f5fae),
  ];
  const glass = 0xa9c8d8, frame = 0x4a5058;
  const shelter = mergeGeometries([
    paint(new THREE.BoxGeometry(3.8, 0.12, 1.7).translate(0, 2.5, 0), frame),
    paint(new THREE.BoxGeometry(3.6, 2.2, 0.05).translate(0, 1.25, -0.7), glass),
    ...[-1, 1].map((sx) => paint(new THREE.BoxGeometry(0.05, 2.2, 1.2).translate(sx * 1.78, 1.25, -0.1), glass)),
    ...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([sx, sz]) => paint(new THREE.BoxGeometry(0.08, 2.5, 0.08).translate(sx * 1.8, 1.25, sz * 0.75), frame)),
    ...sign().map((g) => g.translate(2.4, 0, 0.3)),
  ]);
  const lambert = new THREE.MeshLambertMaterial({ vertexColors: true });
  const { stops, stations, lots } = head.marks;
  add(searchable(head.marks, []));
  instance(shelter, lambert, stops.filter((s) => s.shelter));
  instance(paint(new THREE.BoxGeometry(2.2, 0.08, 0.4).translate(0, 0.45, -0.45), 0x8a6a4a), lambert, stops.filter((s) => s.shelter && s.bench));
  instance(mergeGeometries(sign()), lambert, stops.filter((s) => !s.shelter));
  // sign faces: one canvas atlas (a cell per stop: routes and stop number) on one merged mesh, so 1 draw call for all
  const CW = 64, CH = 80, COLS = 32;
  const atlas = document.createElement("canvas");
  atlas.width = CW * COLS;
  atlas.height = CH * Math.ceil(stops.length / COLS);
  const c = atlas.getContext("2d")!;
  c.textAlign = "center";
  c.textBaseline = "middle";
  const faces = stops.map((s, i) => {
    const [cx, cy] = [(i % COLS) * CW, Math.floor(i / COLS) * CH];
    c.fillStyle = "#1f5fae";
    c.fillRect(cx, cy, CW, CH);
    c.fillStyle = "#fff";
    c.fillRect(cx, cy, CW, 14);
    c.fillStyle = "#1f5fae";
    c.font = "bold 11px system-ui";
    c.fillText("BUS", cx + CW / 2, cy + 7.5);
    c.fillStyle = "#fff";
    const routes = s.routes?.split(", ") ?? [];
    const rows = Array.from({ length: Math.ceil(routes.length / 3) }, (_, k) => routes.slice(3 * k, 3 * k + 3).join(" ")).slice(0, 3);
    c.font = `bold ${rows.length > 2 ? 13 : 17}px system-ui`;
    rows.forEach((r, k) => c.fillText(r, cx + CW / 2, cy + 40 + (k - (rows.length - 1) / 2) * (rows.length > 2 ? 14 : 18), CW - 6));
    c.font = "bold 11px system-ui";
    if (s.ref) c.fillText(`#${s.ref}`, cx + CW / 2, cy + CH - 8, CW - 6);
    // plane uv 0..1 -> this cell; CanvasTexture flips y, so v = 1 is the canvas top
    const g = new THREE.PlaneGeometry(0.43, 0.53);
    const uv = g.attributes.uv;
    for (let k = 0; k < uv.count; k++)
      uv.setXY(k, (cx + uv.getX(k) * CW) / atlas.width, 1 - (cy + (1 - uv.getY(k)) * CH) / atlas.height);
    m.position.set(s.x, st.y(s.x, s.z) - 0.5, s.z);
    m.rotation.y = s.turn;
    m.updateMatrix();
    // in front of the plate: the pole sign's (z 0.06, 0.04 thick), or the shelter's sign moved to (2.4, 0.3)
    return g.translate(s.shelter ? 2.4 : 0, 2.55, (s.shelter ? 0.3 : 0) + 0.085).applyMatrix4(m.matrix);
  });
  if (faces.length) {
    const tex = new THREE.CanvasTexture(atlas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = renderer.capabilities.getMaxAnisotropy(); // signs are seen at a slant
    ground.add(new THREE.Mesh(mergeGeometries(faces), new THREE.MeshLambertMaterial({ map: tex })));
  }
  for (const s of stops) tags.poi(stopRef(s), "stop", s.name, s.x, 3.5, s.z, 320, s.routes);
  for (const l of lots) tags.poi(lotRef(l), "lot", l.name, l.x, 1, l.z, 420);
  for (const s of stations) tags.poi(stationRef(s), "station", s.name, s.x, 6, s.z, Infinity);
  tags.zoom();
  renderer.shadowMap.needsUpdate = true;
  redraw();
  // street furniture: models/_props/<kind>.glb (copied by models.ts), flat x, z, turn per copy, front along local +z
  await Promise.all(Object.entries(head.props ?? {}).map(async ([kind, xzt]) => {
    const root = await loadGlb(`/models/_props/${kind}.glb`).catch((e) => console.warn("no prop model", kind, e));
    const one = root?.getObjectByProperty("isMesh", true) as THREE.Mesh | undefined;
    if (!one) return;
    root!.updateMatrixWorld();
    instance(one.geometry.clone().applyMatrix4(one.matrixWorld), one.material as THREE.Material,
      Array.from({ length: xzt.length / 3 }, (_, i) => ({ x: xzt[3 * i], z: xzt[3 * i + 1], turn: xzt[3 * i + 2] })));
  }));
  renderer.shadowMap.needsUpdate = true;
  redraw();
}
