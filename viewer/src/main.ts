import * as THREE from "three";
import { Line2 } from "three/addons/lines/Line2.js";
import { LineGeometry } from "three/addons/lines/LineGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { BuildingModel, ModelManifest } from "../../schema/model";
import type { CampusIndex, NavGraph, NavNode, Prop } from "../../schema/floorplan";
import { buildingId, type Room } from "./campus/floors";
import { campusScene, type Built, type BuiltFloor } from "./campus/scene";
import { campusTags } from "./campus/tags";
import { floorPlans } from "./campus/plans";
import { loadBuilding, pool } from "./campus/load";
import { loadMap } from "./map/dressing";
import { SHELL_H, WALL_H, type LayoutEntry } from "./campus/building";
import type { Mode } from "./camera/camera";
import { cameraModes } from "./camera/cameraModes";
import { droneView } from "./camera/drone";
import { doneLoading, loadExterior, loadGlb, setTextures } from "./campus/exterior";
import { cell } from "./geometry";
import { mats } from "./mesh";
import { stage } from "./stage";
import { modelPosition } from "./campus/model";
import type { TerrainFile } from "./map/terrain";
import { merge, navigator, type Place } from "./route/nav";
import { findPois, norm, searchable } from "./map/poi";
import { stairPieces } from "./interior/stair";
import { heading, track, type Track } from "./route/walk";
import { EYE, routeViews } from "./camera/walkView";
import { bind, ui, type Layer, type PoiRef, type RoomRef, type Spot, type View } from "./ui/store";
import "./style.css";

interface Layout {
  buildings: Record<string, LayoutEntry>;
}

const STOREY = 4; // m, stair rise at explode 1 (floor heights come from layout.json)
/** ?dev in the URL: draw the navigation graph (scripts/build_graph.py) over the plans. */
const dev = new URLSearchParams(location.search).has("dev");

// ---------- scene ----------

const app = document.getElementById("app")!;
/** Renderer, scene, camera, sky, lights, terrain and the render loop (stage.ts). */
const st = stage(app);
const { renderer, labels, scene, camera, controls, ground, redraw, baseY } = st;
const camMoved = () => (tags.zoom(), redraw());
const views = routeViews(camera, () => walk!, place, camMoved);
const cam = cameraModes(camera, controls, labels.domElement, { ...views, drone: droneView(camera, camMoved) },
  { pick, esc: () => walk && clearRoute(), changed: viewChanged, redraw });
const { look } = cam;
st.run((dt) => {
  if (walk?.playing) play(dt);
  cam.frame(dt);
}, () => {
  if (restack) restackProps();
  doorDetail();
});

// ---------- building geometry (baked offline by bake.ts) ----------

/** Loaded buildings, the selected one and the floor spacing (campus/scene.ts). */
const campus = campusScene(st.y);

/** Building, room and place tags and the search pin (campus/tags.ts). */
const tags = campusTags(st, campus);
/** The shown floor's plan overlay and the raster-only floors (campus/plans.ts). */
const plans = floorPlans(st);

// ---------- interior props (bake.ts, props.ts): models/_interior glbs; stairs, seating and rings built here ----------

const centredBox = new THREE.BoxGeometry(1, 1, 1);
const unitBox = centredBox.clone().translate(0, 0.5, 0); // origin at the bottom centre
const GUARD = 1.07; // m, guard height around a void (REFERENCE.md 4)
const SEAT = 0.54; // m, seat centres along a seating row (REFERENCE.md 10)
type Parts = [THREE.BufferGeometry, THREE.Material][];
/** Lecture seat on a pedestal, facing -z (rows rise along +z, away from the stage). */
const seat = mergeGeometries([
  new THREE.BoxGeometry(0.48, 0.06, 0.44).translate(0, 0.44, -0.04),
  new THREE.BoxGeometry(0.48, 0.46, 0.05).rotateX(0.2).translate(0, 0.7, 0.2),
  new THREE.BoxGeometry(0.08, 0.41, 0.08).translate(0, 0.205, 0.05),
]);
const lambert = (color: number, o: THREE.MeshLambertMaterialParameters = {}): THREE.Material => new THREE.MeshLambertMaterial({ color, ...o });
/** Procedural kinds, instanced like the glbs; colours from models/_interior/REFERENCE.md. */
const PARTS: Record<string, Parts> = {
  tier: [[unitBox, lambert(0x8e9196)]],
  seat: [[seat, lambert(0x5f6b78)]],
  shaft: [[unitBox, lambert(0xa8a8a3)]],
  guard: [[unitBox, lambert(0x9fc4c8, { transparent: true, opacity: 0.3, depthWrite: false })]],
  cap: [[unitBox, lambert(0xb5b8ba)]],
  // stairPieces boxes, centred
  step: [[centredBox, lambert(0xa8a8a3)]],
  nosing: [[centredBox, lambert(0x4a4d50)]],
  landing: [[centredBox, lambert(0x9c958c)]],
  rail: [[centredBox, lambert(0x4a4d50)]],
};
/** Far door: door.glb's bounds as one box (12 triangles, not 128), in its birch leaf colour; 15k doors are most of the props' triangles. */
const farDoor: Parts = [[new THREE.BoxGeometry(1.02, 2.19, 0.215).translate(0, 1.095, -0.0325), lambert(0xb98a5a)]];
const DOOR_FAR = 200; // m from a square's bounds: farther, its doors draw as farDoor
/** Stair pieces rise one storey, so they stretch with the floor spacing. */
const STRETCH = new Set(["step", "nosing", "landing", "rail"]);

/** models/_interior/<name>.glb (copied by models.ts), loaded once: each glb's meshes merged per material. */
const kit: Promise<Record<string, Parts>> = Promise.all(["door", "entrance", "elevator", "pillar_square", "pillar_round", "washroom_sign"].map(async (n) => {
  const root = await loadGlb(`/models/_interior/${n}.glb`);
  root.updateMatrixWorld();
  const by = new Map<THREE.Material, THREE.BufferGeometry[]>();
  root.traverse((o) => {
    const m = o as THREE.Mesh, mat = m.material as THREE.Material;
    if (m.isMesh) by.set(mat, [...(by.get(mat) ?? []), m.geometry.clone().applyMatrix4(m.matrixWorld)]);
  });
  return [n, [...by].map(([mat, gs]) => [mergeGeometries(gs), mat])] as [string, Parts];
})).then(Object.fromEntries);

/** Instances sharing one matrix list: `base` holds their matrices relative to their floor, which restackProps follows. */
interface PropSet { ims: THREE.InstancedMesh[]; base: Float32Array; floors: BuiltFloor[]; stretch: boolean }
const propSets: PropSet[] = [];

/** Every floor's props (bake.ts props.json), loaded once for the whole campus: one instanced mesh per kind, material and
 * CELL-metre square, so they cost a few hundred draw calls. Rings: a shaft becomes one full-storey wall per edge, a void
 * a glass guard with a steel cap; a stair becomes its stairPieces boxes. */
async function loadProps() {
  const [all, glbs]: [Record<string, Prop[]>, Record<string, Parts>] = await Promise.all([fetch("/props.json").then((r) => r.json()), kit]);
  const at = new Map<string, { k: string; m: number[]; floors: BuiltFloor[] }>();
  const m = new THREE.Object3D();
  let floor: BuiltFloor;
  const add = (k: string, mx: THREE.Matrix4) => {
    const key = `${k} ${cell(mx.elements[12], mx.elements[14])}`;
    const set = at.get(key) ?? at.set(key, { k, m: [], floors: [] }).get(key)!;
    set.m.push(...mx.elements);
    set.floors.push(floor);
  };
  const put = (k: string, x: number, y: number, z: number, rot: number, sx = 1, sy = 1, sz = 1) => {
    m.position.set(x, y, z);
    m.rotation.set(0, rot, 0);
    m.scale.set(sx, sy, sz);
    m.updateMatrix();
    add(k, m.matrix);
  };
  for (const f of [...campus.buildings()].flatMap((b) => b.floors)) {
    floor = f;
    for (const p of all[f.id] ?? []) {
      if ("ring" in p) {
        p.ring.forEach(([ax, az], i) => {
          const [bx, bz] = p.ring[(i + 1) % p.ring.length];
          const x = (ax + bx) / 2, z = (az + bz) / 2, rot = Math.atan2(az - bz, bx - ax), l = Math.hypot(bx - ax, bz - az);
          if (p.kind === "shaft") put("shaft", x, 0, z, rot, l, SHELL_H, 0.15);
          else put("guard", x, 0, z, rot, l, GUARD, 0.02), put("cap", x, GUARD, z, rot, l + 0.05, 0.05, 0.05);
        });
        continue;
      }
      const { x, z, rot, w = 1, d = 1 } = p;
      if (p.kind === "stair") {
        const turn = new THREE.Matrix4().makeRotationY(rot).setPosition(x, 0, z);
        for (const s of stairPieces(w, d, STOREY, p.treads, p.flights)) {
          m.position.set(s.x, s.y, s.z);
          m.rotation.set(-(s.pitch ?? 0), 0, 0);
          m.scale.set(s.w, s.h, s.d);
          m.updateMatrix();
          add(s.part, m.matrix.premultiply(turn));
        }
      } else if (p.kind === "seating") {
        const y = p.y ?? 0, n = Math.max(1, Math.round(w / SEAT));
        if (y > 0) put("tier", x, 0, z, rot, w, y, d); // a step from the floor up to its row
        for (let i = 0; i < n; i++) {
          const o = (i - (n - 1) / 2) * SEAT;
          put("seat", x + Math.cos(rot) * o, y, z - Math.sin(rot) * o, rot);
        }
      } else if (p.kind === "pillar") put(p.round ? "pillar_round" : "pillar_square", x, 0, z, rot, w, SHELL_H, d);
      // door.glb's leaf is centred 0.048 m off its frame line: move it across the (zero-thickness) wall so both sides see it (0.04, not 0.048, keeps the lite glass off the wall plane)
      else if (p.kind === "door") put("door", x + Math.sin(rot) * 0.04, 0, z + Math.cos(rot) * 0.04, rot);
      else if (p.kind === "elevator") put("elevator", x + (Math.sin(rot) * d) / 2, 0, z + (Math.cos(rot) * d) / 2, rot); // the glb stands on the door wall
      else put(p.kind === "washroom" ? "washroom_sign" : p.kind, x, 0, z, rot);
    }
  }
  for (const { k, m, floors } of at.values()) {
    const shared = new THREE.InstancedBufferAttribute(new Float32Array(m.length), 16); // one upload for all the kind's materials
    const parts = k === "door" ? [...glbs.door, ...farDoor] : glbs[k] ?? PARTS[k];
    const ims = parts.map(([geo, mat]) => {
      const im = Object.assign(new THREE.InstancedMesh(geo, mat, floors.length), { instanceMatrix: shared, name: "props" });
      if (k === "door") im.userData.far = mat === farDoor[0][1];
      scene.add(im);
      return im;
    });
    propSets.push({ ims, base: new Float32Array(m), floors, stretch: STRETCH.has(k) });
  }
  restack = true;
  redraw();
}

/** door.glb near the camera, farDoor beyond DOOR_FAR. */
function doorDetail() {
  for (const { ims } of propSets) {
    if (!ims.some((im) => im.userData.far)) continue;
    const near = ims[0].boundingSphere!.distanceToPoint(camera.position) < DOOR_FAR;
    for (const im of ims) im.visible = near !== !!im.userData.far;
  }
}

/** Set when floors move or hide or exteriors toggle: the next frame restacks the props, once however many changes came. */
let restack = false;
/** World matrices of all props from their floors: lifted with the floor spacing, left out while their floor is hidden
 * or their building's exterior model (opaque) is shown around them. */
function restackProps() {
  restack = false;
  for (const { ims, base, floors, stretch } of propSets) {
    const a = ims[0].instanceMatrix.array as Float32Array;
    let n = 0;
    floors.forEach((f, i) => {
      if (!f.group.visible || exteriors.get(buildingId(f.id))?.visible) return; // cut away by showFloor, or unseen
      const o = 16 * n++;
      a.set(base.subarray(16 * i, 16 * i + 16), o);
      if (stretch) for (const k of [1, 5, 9, 13]) a[o + k] *= campus.explode;
      a[o + 13] += campus.y(f); // building ground + floor
    });
    ims[0].instanceMatrix.needsUpdate = true;
    for (const im of ims) (im.count = n), im.computeBoundingSphere();
  }
}

// ---------- UI: the React overlay (ui/App.tsx) reads `ui` state and calls the actions bound at the end ----------

ui.set({ dev });
const layer = (l: Layer) => ui.get().layers[l];
/** Progress text while loading or rendering; "" hides it. */
const status = (loading: string) => ui.set({ loading });

/** Exterior models by building code; buildings without one show only their floors and shells. */
const exteriors = new Map<string, THREE.Object3D>();

function setVisible(name: string, on: boolean) {
  for (const b of campus.buildings()) b.group.traverse((o) => o.name === name && (o.visible = on));
  redraw();
}

function setLayer(l: Layer, on: boolean) {
  ui.set({ layers: { ...ui.get().layers, [l]: on } });
  if (l === "ground") (ground.visible = on), redraw();
  else if (l === "walls") setVisible("wall", on);
  else if (l === "shells") setVisible("shell", on);
  else if (l === "labels") labels.domElement.classList.toggle("hidden", !on);
  else if (l === "exteriors") showExteriors();
  else if (l === "textures") { for (const o of exteriors.values()) setTextures(o, on); redraw(); }
  else if (l === "graph") setVisible("nav", on);
}

function setExplode(v: number) {
  campus.setExplode(v);
  ui.set({ explode: v });
  for (const v of navLinks) v.scale.y = campus.explode;
  restack = true;
  restackCampus?.();
  restackRoute();
  place();
  tags.zoom();
  redraw();
}

/** Exteriors on in the campus view; the selected building's is hidden so its floors show. */
function showExteriors() {
  const on = layer("exteriors");
  // in walk view, also the one the walker is in: from inside, its model would wall them in
  for (const [code, o] of exteriors) o.visible = on && code !== campus.current?.id && !(cam.mode === "walk" && code === walkIn);
  restack = true;
  renderer.shadowMap.needsUpdate = true;
  redraw();
}

function select(id: string | null, frame = true) {
  const current = campus.select(id);
  if (current) tags.rooms(current);
  showExteriors();
  ui.set({ building: current && { id: current.id, name: current.name, floors: current.floors.map((f) => ({ id: f.id, level: f.level })).reverse() } });
  showFloor(null);
  if (current && frame) {
    const { center, size } = current.entry;
    // raster floors can be larger than the footprint, so frame what is drawn
    const drawn = current.floors.map((f) => Math.max(f.region[2] - f.region[0], f.region[3] - f.region[1]) * f.x.mpp);
    look(new THREE.Vector3(center[0], current.base, center[1]), Math.max(...size, ...drawn, 60));
  }
}

async function showFloor(floorId: string | null) {
  redraw(); // for the sync changes below; the overlay redraws when it arrives
  plans.clear();
  tags.unpin();
  if (ui.get().place) ui.set({ place: null }); // goToRoom sets it again after this
  const f = campus.showFloor(floorId);
  ground.visible = layer("ground");
  tags.zoom();
  if (dev) navCount(f?.id);
  restack = true; // props follow their floors' visibility
  ui.set({ floor: f ? f.id : null });
  if (!f) return status("");
  if (f.order < 1) ground.visible = false;
  status(`Rendering floor ${f.level}…`);
  if (await plans.draw(f)) status("");
}

// ---------- dev: navigation graph ----------

const NAV_Y = 0.3; // above the plan overlay (0.12), below room walls
const navColor: Record<string, number> = {
  corridor: 0x2563eb, door: 0x16a34a, space: 0x6b7280, stair: 0xea580c, elevator: 0x9333ea,
  exit: 0xdb2777, outdoor: 0x0d9488, building_link: 0xca8a04,
};
const navMats = {
  pt: new THREE.PointsMaterial({ size: 5, sizeAttenuation: false, vertexColors: true }),
  line: new THREE.LineBasicMaterial({ vertexColors: true }),
};
const NAV_CUT = 0xdc2626;
const css = (hex: number) => "#" + hex.toString(16).padStart(6, "0");
if (dev)
  ui.set({
    navKey: [...([["corridor", "Corridor"], ["door", "Door"], ["space", "Room"], ["stair", "Stair"], ["elevator", "Elevator"],
      ["exit", "Exit"], ["outdoor", "Outdoor"], ["building_link", "Bridge/tunnel"]] as const)
      .map(([k, label]) => ({ label, color: css(navColor[k]) })), { label: "Cut off", color: css(NAV_CUT) }],
  });

/** Per building, per floor: node, edge and cut-off counts. A stair/elevator link counts on its lower floor. */
const navStats = new Map<string, Map<string, { nodes: number; edges: number; cut: number }>>();

function navCount(floorId?: string) {
  const { current } = campus;
  const floors = current ? [...(navStats.get(current.id)?.values() ?? [])] : [...navStats.values()].flatMap((m) => [...m.values()]);
  const one = floorId && current ? navStats.get(current.id)?.get(floorId) : undefined;
  const pick = floorId ? (one ? [one] : []) : floors;
  const sum = (k: "nodes" | "edges" | "cut") => pick.reduce((a, f) => a + f[k], 0).toLocaleString();
  const where = current ? `${current.id}${floorId ? ` floor ${current.floors.find((f) => f.id === floorId)?.level}` : ""}` : `Campus (${navStats.size} buildings)`;
  ui.set({ navCount: `${where}: ${sum("nodes")} nodes · ${sum("edges")} edges · ${sum("cut")} cut off` });
}

/** Stair/elevator links, drawn in the building group: their y follows the floor spacing via scale.y. */
const navLinks: THREE.Object3D[] = [];

function navObject(kind: "pt" | "line", pos: number[], col: number[]) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("color", new THREE.Float32BufferAttribute(col, 3));
  return Object.assign(kind === "pt" ? new THREE.Points(g, navMats.pt) : new THREE.LineSegments(g, navMats.line), { name: "nav" });
}

/** Node ids in the largest connected piece of the graph. */
function mainComponent(g: NavGraph) {
  const adj = new Map<string, string[]>();
  for (const e of g.edges) {
    adj.set(e.from, [...(adj.get(e.from) ?? []), e.to]);
    adj.set(e.to, [...(adj.get(e.to) ?? []), e.from]);
  }
  const seen = new Set<string>();
  let best = new Set<string>();
  for (const n of g.nodes) {
    if (seen.has(n.id)) continue;
    const comp = new Set([n.id]);
    for (const v of comp) for (const w of adj.get(v) ?? []) if (!seen.has(w)) seen.add(w), comp.add(w);
    seen.add(n.id);
    if (comp.size > best.size) best = comp;
  }
  return best;
}

/** Nodes coloured by kind (red: cut off from the building's main graph), edges per floor, links between floors. */
function drawGraph(b: Built, g: NavGraph) {
  const floors = new Map(b.floors.map((f) => [f.id, f]));
  const byId = new Map(g.nodes.map((n) => [n.id, n]));
  const linked = mainComponent(g);
  const stats = new Map<string, { nodes: number; edges: number; cut: number }>();
  const stat = (id: string) => stats.get(id) ?? stats.set(id, { nodes: 0, edges: 0, cut: 0 }).get(id)!;
  for (const n of g.nodes) (stat(n.floorId).nodes++, linked.has(n.id) || stat(n.floorId).cut++);
  for (const e of g.edges) {
    const a = byId.get(e.from)!, z = byId.get(e.to)!;
    stat((floors.get(a.floorId)?.y ?? 0) <= (floors.get(z.floorId)?.y ?? 0) ? a.floorId : z.floorId).edges++;
  }
  navStats.set(b.id, stats);
  navCount(campus.current ? ui.get().floor ?? undefined : undefined);
  const c = new THREE.Color();
  const rgb = (hex: number) => c.setHex(hex).toArray();
  const per = new Map<string, { pts: number[]; pc: number[]; seg: number[]; sc: number[] }>();
  const at = (id: string) => per.get(id) ?? per.set(id, { pts: [], pc: [], seg: [], sc: [] }).get(id)!;
  for (const n of g.nodes) {
    const f = at(n.floorId);
    f.pts.push(n.point[0], NAV_Y, n.point[1]);
    f.pc.push(...rgb(linked.has(n.id) ? navColor[n.kind] ?? 0 : NAV_CUT));
  }
  const vSeg: number[] = [], vCol: number[] = [];
  for (const e of g.edges) {
    const a = byId.get(e.from)!, z = byId.get(e.to)!;
    const col = rgb(navColor[e.kind] ?? navColor.corridor);
    if (a.floorId === z.floorId) {
      at(a.floorId).seg.push(a.point[0], NAV_Y, a.point[1], z.point[0], NAV_Y, z.point[1]);
      at(a.floorId).sc.push(...col, ...col);
      continue;
    }
    const ya = floors.get(a.floorId)?.y ?? 0, yz = floors.get(z.floorId)?.y ?? 0;
    vSeg.push(a.point[0], ya + NAV_Y, a.point[1], z.point[0], yz + NAV_Y, z.point[1]);
    vCol.push(...col, ...col);
  }
  for (const [id, d] of per) {
    const f = floors.get(id);
    if (!f) continue;
    f.group.add(navObject("pt", d.pts, d.pc));
    if (d.seg.length) f.group.add(navObject("line", d.seg, d.sc));
  }
  if (vSeg.length) {
    const v = navObject("line", vSeg, vCol);
    v.scale.y = campus.explode;
    navLinks.push(v);
    b.group.add(v);
  }
  redraw();
}

/** Campus graph lines at the current floor spacing; set by drawCampus. */
let restackCampus: (() => void) | null = null;

/** Campus graph: walkways, exit -> walkway edges and bridges/tunnels, in the scene (they span buildings). */
async function drawCampus(c: NavGraph) {
  const all = merge([...(await Promise.all([...campus.ids()].map((id) => navGraph(id).catch(() => empty)))), c]);
  const byId = new Map(all.nodes.map((n) => [n.id, n]));
  const ends: [NavNode, NavNode][] = [], col: number[] = [], rgb = new THREE.Color();
  for (const e of c.edges) {
    const a = byId.get(e.from), z = byId.get(e.to);
    if (!a || !z) continue;
    rgb.setHex(navColor[e.kind === "building_link" ? e.kind : a.kind === "exit" || z.kind === "exit" ? "exit" : "outdoor"]);
    ends.push([a, z]);
    col.push(...rgb.toArray(), ...rgb.toArray());
  }
  const pos = () => ends.flatMap(([a, z]) => [a.point[0], campus.nodeY(a) + NAV_Y, a.point[1], z.point[0], campus.nodeY(z) + NAV_Y, z.point[1]]);
  const v = navObject("line", pos(), col);
  restackCampus = () => v.geometry.setAttribute("position", new THREE.Float32BufferAttribute(pos(), 3));
  scene.add(v);
  redraw();
}

// ---------- room and place search ----------

/** Map places search finds (poi.ts), filled as the map and the models load. */
const places: PoiRef[] = [];
const ref = (b: Built, f: BuiltFloor, r: Room): RoomRef => ({ b: b.id, bName: b.name, f: f.id, level: f.level, room: r[0] });

/** Rooms matching q (building code plus room, or the room alone), at most 30. */
function searchRooms(query: string): RoomRef[] {
  const q = norm(query), hits: RoomRef[] = [];
  if (q) for (const b of campus.buildings()) for (const f of b.floors) for (const r of f.rooms) {
    if (hits.length >= 30) return hits;
    if (norm(b.id + r[0]).includes(q) || norm(r[0]).startsWith(q)) hits.push(ref(b, f, r));
  }
  return hits;
}

const search = (q: string): Spot[] => [...findPois(places, q), ...searchRooms(q)];

function goToRoom(b: Built, f: BuiltFloor, r: Room) {
  const [label, x, z] = r;
  select(b.id, false);
  showFloor(f.id);
  ui.set({ place: ref(b, f, r) });
  tags.pin(`${b.id} ${label}`, f.group, x, 1.5, z);
  look(new THREE.Vector3(x, campus.y(f), z), 40, 1200);
}

function goToPoi(p: PoiRef) {
  select(null, false);
  ui.set({ place: p });
  const y = st.y(p.x, p.z);
  tags.pin(p.name, scene, p.x, y + 9, p.z); // above the place's own tag (stations sit at 6 m)
  look(new THREE.Vector3(p.x, y, p.z), 60, 1200);
}

// ---------- routing ----------

/** NavGraph per building and "campus" (walkways, bridges) from scripts/build_graph.py, fetched once. */
const navs = new Map<string, Promise<NavGraph>>();
const navGraph = (id: string) =>
  navs.get(id) ?? navs.set(id, fetch(`/graph/${id}.json`).then((r) => r.json())).get(id)!;
const empty: NavGraph = { nodes: [], edges: [] };
const routePts = (nodes: NavNode[]) => nodes.map((n): [number, number, number] => [n.point[0], campus.nodeY(n) + ROUTE_Y, n.point[1]]);
/** One route finder over every loaded building joined by the campus graph, built on first use. */
let finder: Promise<ReturnType<typeof navigator>> | null = null;
const campusFinder = () =>
  (finder ??= Promise.all([...campus.ids(), "campus"].map((id) => navGraph(id).catch(() => (console.warn(id, "no graph"), empty))))
    .then((gs) => navigator(merge(gs))));
const ROUTE_Y = 0.5; // above the nav overlay
const routeMat = new LineMaterial({ color: 0xc2410c, linewidth: 5, depthTest: false }); // width in px; drawn over walls (map view, see viewChanged)
let routeLine: Line2 | null = null;
/** Drop the route line and its walk: back to the plain map. */
const dropRoute = () => (routeLine?.removeFromParent(), routeLine?.geometry.dispose(), (routeLine = null), endWalk(), redraw());
/** Also drop the route's readout. */
const clearRoute = () => (dropRoute(), ui.set({ route: null }));
let routeToken = 0;

/** Where the route finder starts or ends for a room or map place; null for a room not loaded. */
function navPlace(s: Spot): Place | null {
  if ("kind" in s) return { id: "", floorId: "outdoor", x: s.x, z: s.z }; // snaps to the nearest outdoor node
  const r = campus.resolve(s);
  return r && { id: r[2][3], floorId: r[1].id, x: r[2][1], z: r[2][2] };
}

async function routeTo(fromRef: Spot, toRef: Spot) {
  const t = ++routeToken;
  dropRoute();
  const a = navPlace(fromRef), z = navPlace(toRef);
  const say = (msg: string, busy = false) => ui.set({ route: { busy, msg, from: fromRef, to: toRef } });
  if (!a || !z) return say("That room is not loaded yet.");
  say("Finding a route…", true);
  let found;
  try {
    found = (await campusFinder())(a, z, ui.get().profile);
  } catch (e) {
    console.error(e);
    if (t === routeToken) say("No navigation graph (run scripts/build_graph.py).");
    return;
  }
  if (t !== routeToken) return; // a newer route was asked for while this one waited
  if (!found) return say("No route between these places.");
  routeLine = new Line2(new LineGeometry().setPositions(routePts(found.nodes).flat()), routeMat);
  routeLine.renderOrder = 10;
  scene.add(routeLine);
  startWalk(found.nodes, found.meters);
  const floorIds = [...new Set(found.nodes.map((n) => n.floorId))];
  const where = (n: NavNode) => campus.buildingOf(n.floorId)?.id ?? "outside";
  const legs = found.nodes.map(where).filter((v, i, a) => v !== a[i - 1]);
  ui.set({ route: { busy: false, msg: "", from: fromRef, to: toRef, meters: found.meters,
    via: legs.length > 1 ? `via ${legs.join(" › ")}` : floorIds.length > 1 ? `${floorIds.length} floors` : "" } });
  select(legs.length === 1 && legs[0] !== "outside" ? legs[0] : null, false);
  if (floorIds.length === 1) showFloor(floorIds[0]);
  const xs = found.nodes.map((n) => n.point[0]), zs = found.nodes.map((n) => n.point[1]);
  const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  const y = legs.length === 1 ? campus.nodeY(found.nodes[0]) : st.y((x0 + x1) / 2, (z0 + z1) / 2);
  look(new THREE.Vector3((x0 + x1) / 2, y, (z0 + z1) / 2), Math.max(x1 - x0, z1 - z0, 40), 1200);
}

/** Route line and walk track again at the current floor spacing (a scale would also stretch the ground heights). */
function restackRoute() {
  if (!walk || !routeLine) return;
  routeLine.geometry.dispose();
  routeLine.geometry = new LineGeometry().setPositions(routePts(walk.nodes).flat());
  const t = track(walk.nodes.map((n) => [n.point[0], campus.nodeY(n), n.point[1]]));
  walk.s *= t.length / (walk.track.length || 1);
  walk.track = t;
  walkUI({ max: t.length });
}

// ---------- walk-through ----------

const WALK_SPEED = 1.4; // m/s: average walking pace
const SPEEDS = [0.5, 1, 2, 4];
/** Playback speed, a multiple of WALK_SPEED; kept across walks. */
let speed = 1;
/** Route being played back: its nodes and track, metres walked, the route's heading and the user's look offset (turn, pitch). */
let walk: { nodes: NavNode[]; meters: number; track: Track; s: number; playing: boolean; yaw: number; turn: number; pitch: number } | null = null;
/** Floor follow view last showed (it selects the walker's building and floor), and the pick before it, to give back after. */
let followFloor = "", followBack: { b: string | null; f: string } = { b: null, f: "" };
/** Building the walker is in ("" outside); its exterior is hidden in walk view. */
let walkIn = "";

/** Walker: a fixed-size blue dot with a white ring, like a map app's position dot, so it never grows over the room tags. */
const dot = Object.assign(document.createElement("canvas"), { width: 64, height: 64 });
{
  const g = dot.getContext("2d")!;
  Object.assign(g, { shadowColor: "#0006", shadowBlur: 6, shadowOffsetY: 2, fillStyle: "#fff" });
  g.arc(32, 30, 22, 0, 2 * Math.PI);
  g.fill();
  g.shadowColor = "transparent";
  g.fillStyle = "#1d4ed8";
  g.beginPath();
  g.arc(32, 30, 15, 0, 2 * Math.PI);
  g.fill();
}
const dotMap = new THREE.CanvasTexture(dot);
dotMap.colorSpace = THREE.SRGBColorSpace;
const marker = new THREE.Sprite(new THREE.SpriteMaterial({ map: dotMap, depthTest: false, sizeAttenuation: false }));
marker.scale.setScalar(0.018); // of the view height at fov 45: about 20 px across
marker.renderOrder = 11; // over the route line
const mini = document.createElement("canvas");
mini.className = "minimap";
mini.hidden = true;
mini.setAttribute("role", "img");
mini.setAttribute("aria-label", "Route minimap, north up");
app.append(mini);
/** Walk readout for the overlay; place() refreshes it every frame of playback. */
const walkUI = (patch: Partial<NonNullable<ReturnType<typeof ui.get>["walk"]>>) => {
  const w = ui.get().walk;
  if (w) ui.set({ walk: { ...w, ...patch } });
};
const nextSpeed = () => ((speed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]), walkUI({ speed }));

function startWalk(nodes: NavNode[], meters: number) {
  const t = track(nodes.map((n) => [n.point[0], campus.nodeY(n), n.point[1]]));
  walk = { nodes, meters, track: t, s: 0, playing: false, yaw: heading(t, 0) ?? 0, turn: 0, pitch: 0 };
  ui.set({ walk: { playing: false, s: 0, max: t.length, speed, view: "map", where: "", walked: 0, meters } });
  mini.hidden = false;
  mini.dataset.view = "map";
  scene.add(marker);
  setPlaying(false);
  place();
}

function endWalk() {
  if (!walk) return;
  cam.go("map");
  walk = null;
  marker.removeFromParent();
  mini.hidden = true;
  ui.set({ walk: null });
}

function setPlaying(on: boolean) {
  if (!walk) return;
  if (on && walk.s >= walk.track.length) walk.s = 0; // at the end: play again from the start
  walk.playing = on;
  walkUI({ playing: on });
}

/** Advance playback by dt seconds; capped so a tab coming back from the background does not jump. */
function play(dt: number) {
  const w = walk!;
  w.s = Math.min(w.track.length, w.s + Math.min(dt, 0.5) * WALK_SPEED * speed);
  if (w.s >= w.track.length) setPlaying(false);
  place();
}

/** Route view (walk, follow or map) a camera mode shows. */
const viewOf = (m: Mode): View => (m === "walk" || m === "follow" ? m : "map");
/** Scene side of a camera mode step (see cameraModes): the drone's readout, and the route views' walls, route line, exteriors and floor pick. */
function viewChanged(from: Mode, to: Mode) {
  if (from === "drone" || to === "drone") {
    ui.set({ drone: to === "drone" });
    labels.domElement.classList.toggle("flying", to === "drone");
    tags.zoom();
    redraw();
  }
  const v = viewOf(to), human = v === "walk";
  if (!walk || viewOf(from) === v) return;
  if (from === "follow") {
    followFloor = "";
    select(followBack.b, false);
    if (followBack.f) showFloor(followBack.f);
  } else if (v === "follow") followBack = { b: campus.current?.id ?? null, f: ui.get().floor ?? "" };
  walk.turn = walk.pitch = 0;
  // room walls (baked 0..WALL_H) rise to the shell's height in walk view, so rooms and corridors close in at eye level
  for (const b of campus.buildings()) b.group.traverse((o) => o.name === "wall" && (o.position.y = o.scale.y = (human ? SHELL_H : WALL_H) / 2));
  routeMat.depthTest = human; // over walls on the map; behind them at eye level
  walkUI({ view: v });
  mini.dataset.view = v;
  labels.domElement.classList.toggle("looking", human);
  showExteriors();
  place();
}

const SILL = 1; // m, solid wall under the windows
const facadeMats = [
  new THREE.MeshLambertMaterial({ color: 0x8f8b84, side: THREE.DoubleSide }),
  new THREE.MeshLambertMaterial({ color: 0x6f93a8, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false }),
];
/** Facade of the floor being walked: a sill and a glass band on the floor outline (its shell's geometry), in place of the faint shell. */
let facade: { floor: BuiltFloor; shell: THREE.Object3D; parts: THREE.Mesh[] } | null = null;
function facadeOn(f: BuiltFloor | undefined) {
  if (facade?.floor === f) return;
  if (facade) {
    for (const m of facade.parts) m.removeFromParent(); // geometry is the shell's: not disposed
    facade.shell.visible = layer("shells");
    facade = null;
  }
  const shell = f?.group.getObjectByName("shell") as THREE.Mesh | undefined;
  if (!f || !shell) return;
  // shell geometry spans y -1..1 (quantized 0..SHELL_H): position and scale place each band
  const parts = [[0, SILL], [SILL, SHELL_H]].map(([y0, y1], k) => {
    const m = new THREE.Mesh(shell.geometry, facadeMats[k]);
    m.position.set(shell.position.x, (y0 + y1) / 2, shell.position.z);
    m.scale.set(shell.scale.x, (y1 - y0) / 2, shell.scale.z);
    return m;
  });
  f.group.add(...parts);
  shell.visible = false;
  facade = { floor: f, shell, parts };
}

/** Clipping box (outward normals) around the walked route's nearest door, cutting its leaf and the room wall in it so the door reads open. */
const doorway = Array.from({ length: 6 }, () => new THREE.Plane());
const OPEN = [0.46, 2.14, 0.2]; // m: half width, height, half depth of door.glb's opening (915 x 2134 mm leaf), across the wall
renderer.localClippingEnabled = true;
Object.assign(mats.wall, { clippingPlanes: doorway, clipIntersection: true });
kit.then((k) => { for (const [, m] of k.door) Object.assign(m, { clippingPlanes: doorway, clipIntersection: true }); });
function openDoor(at: THREE.Vector3 | null) {
  doorway[0].set(new THREE.Vector3(0, 1, 0), 1e9); // whole scene on the kept side: nothing clipped
  const dist = (n: NavNode) => at!.distanceTo(new THREE.Vector3(n.point[0], campus.nodeY(n), n.point[1]));
  const door = at && walk?.nodes.filter((n) => n.kind === "door").sort((a, b) => dist(a) - dist(b))[0];
  if (!door) return;
  // only room -> corridor doors have a rot; others face along the route through them
  const k = walk!.nodes.indexOf(door), [p, q] = [walk!.nodes[k - 1] ?? door, walk!.nodes[k + 1] ?? door];
  const c = new THREE.Vector3(door.point[0], campus.nodeY(door), door.point[1]), r = door.rot ?? Math.atan2(q.point[0] - p.point[0], q.point[1] - p.point[1]);
  const ax = new THREE.Vector3(Math.cos(r), 0, -Math.sin(r)), az = new THREE.Vector3(Math.sin(r), 0, Math.cos(r)), up = new THREE.Vector3(0, 1, 0);
  ([[ax, OPEN[0]], [ax.clone().negate(), OPEN[0]], [up, OPEN[1]], [up.clone().negate(), 0.05], [az, OPEN[2]], [az.clone().negate(), OPEN[2]]] as const)
    .forEach(([n, d], i) => doorway[i].setFromNormalAndCoplanarPoint(n, c.clone().addScaledVector(n, d)));
}
// fresh Planes clip x < 0: start with nothing clipped until a walk places the doorway
openDoor(null);

/** Put the marker (map view) at the walked distance, or open the walk view's door and facade; update the readout and minimap. */
let readoutAt = 0;
function place() {
  if (!walk) return;
  const { p: [x, y, z], i } = walk.track.at(walk.s);
  walk.yaw = heading(walk.track, walk.s) ?? walk.yaw;
  const human = cam.mode === "walk"; // its camera follows in the next frame (see routeViews)
  marker.position.set(x, y + 1.2, z);
  marker.visible = !human;
  const n = walk.nodes[i], b = campus.buildingOf(n.floorId), bid = b?.id ?? "";
  // follow view looks down into the walker's floor: their building selected (its exterior off) and the floors above cut away
  if (cam.mode === "follow" && n.floorId !== followFloor) {
    followFloor = n.floorId;
    if ((campus.current?.id ?? "") !== bid) select(b ? bid : null, false);
    if (b) showFloor(n.floorId);
  }
  facadeOn(human ? campus.floor(n.floorId) : undefined);
  openDoor(human ? new THREE.Vector3(x, y + EYE, z) : null);
  if (bid !== walkIn) {
    walkIn = bid;
    if (human) showExteriors();
  }
  const where = b ? `${bid} floor ${campus.floor(n.floorId)?.level ?? "?"}` : "Outside";
  // during playback the overlay re-renders at most every 100 ms, not every frame; play() stops before its last place(), so the end still shows
  if (!walk.playing || performance.now() - readoutAt >= 100) {
    readoutAt = performance.now();
    // the track also counts storey heights, the route's metres do not: report the route's, so both readouts agree
    walkUI({ s: walk.s, where, walked: Math.round((walk.s / (walk.track.length || 1)) * walk.meters) });
  }
  drawMini(x, z, i);
  redraw();
}

/** North-up plan of the route: walked part solid, the rest faded, start and end dots, the walker as an arrow. */
function drawMini(x: number, z: number, seg: number) {
  const w = walk!, pts = w.track.pts, size = mini.clientWidth, d = devicePixelRatio;
  if (mini.width !== size * d) mini.width = mini.height = size * d;
  const c = mini.getContext("2d")!;
  c.setTransform(d, 0, 0, d, 0, 0);
  c.clearRect(0, 0, size, size);
  const xs = pts.map((p) => p[0]), zs = pts.map((p) => p[2]);
  const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  const k = (size - 28) / Math.max(x1 - x0, z1 - z0, 20);
  // canvas y grows down like world z (south), so north is up
  const to = (px: number, pz: number): [number, number] => [size / 2 + (px - (x0 + x1) / 2) * k, size / 2 + (pz - (z0 + z1) / 2) * k];
  const line = (ps: [number, number][], style: string) => {
    c.beginPath();
    for (const p of ps) c.lineTo(...p);
    c.strokeStyle = style;
    c.stroke();
  };
  c.lineJoin = c.lineCap = "round";
  c.lineWidth = 3;
  line(pts.map((p) => to(p[0], p[2])), "#c2410c55");
  line([...pts.slice(0, seg + 1).map((p) => to(p[0], p[2])), to(x, z)], "#c2410c");
  const dot = ([px, py]: [number, number], fill: string) => {
    c.beginPath();
    c.arc(px, py, 4, 0, 7);
    c.fillStyle = fill;
    c.fill();
  };
  dot(to(pts[0][0], pts[0][2]), "#16a34a");
  dot(to(pts[pts.length - 1][0], pts[pts.length - 1][2]), "#c2410c");
  c.translate(...to(x, z));
  c.rotate(-(cam.mode === "walk" ? w.yaw + w.turn : w.yaw)); // camera looks along (-sin yaw, -cos yaw) in x, z
  c.beginPath();
  c.moveTo(0, -8);
  c.lineTo(5.5, 6);
  c.lineTo(0, 3);
  c.lineTo(-5.5, 6);
  c.closePath();
  c.fillStyle = "#1d4ed8";
  c.strokeStyle = "#fff";
  c.lineWidth = 1.5;
  c.fill();
  c.stroke();
}

/** Map view: a click on a tag picks its building, room or place, on the empty map the whole campus. */
function pick(e: MouseEvent) {
  const { room, poi, id } = tags.hit(e);
  if (room) return goToRoom(...room); // like picking it in the room search
  if (poi) return goToPoi(poi); // like picking it in search
  if (id || campus.current || ui.get().place) select(id); // select(null) also drops a picked place and its pin
}

// ---------- load ----------

/** Exterior models, nearest the campus centre first; a model that fails keeps the building's shell. `map`: loadMap, which also decodes Draco. */
async function loadExteriors(map: Promise<unknown>) {
  const { models }: ModelManifest = await (await fetch("/models.json")).json();
  places.push(...searchable({ stops: [], stations: [], lots: [], trains: [] }, models));
  const dist = (m: BuildingModel) => Math.hypot(...modelPosition(m));
  const jobs = [...models].sort((a, b) => dist(a) - dist(b)).map((m) => async () => {
    try {
      const o = await loadExterior(m);
      o.position.y = baseY(m.code, o.position.x, o.position.z);
      exteriors.set(m.code, o);
      setTextures(o, layer("textures"));
      o.traverse((c) => (c.castShadow = c.receiveShadow = true));
      scene.add(o);
      showExteriors();
    } catch (err) {
      console.error(m.code, err);
    }
  });
  await pool(jobs, 2);
  await map; // its train model needs the Draco workers doneLoading stops
  doneLoading();
}

async function main() {
  const [index, layout, heights]: [CampusIndex, Layout, TerrainFile | null] = await Promise.all([
    fetch("/campus.json").then((r) => r.json()),
    fetch("/layout.json").then((r) => r.json()),
    // optional: without it the campus is flat
    fetch("/terrain.json").then((r) => r.json()).catch(() => (console.warn("no terrain.json: run scripts/fetch_terrain.py"), null)),
  ]);
  st.setTerrain(heights);
  const entries = index.buildings.filter((b) => layout.buildings[b.id]);
  // frame the main campus only: placed buildings include far sites (Spy Hill, the observatory)
  const main = entries.filter((b) => layout.buildings[b.id].component === 0);
  const xs = main.map((b) => layout.buildings[b.id].center);
  const span = Math.max(...xs.map((c) => Math.hypot(c[0], c[1])), 200);
  look(new THREE.Vector3(0, 0, 0), span * 1.4);
  st.fit(span);
  redraw();
  const map = loadMap(st, tags, (p) => places.push(...p)).catch((e) => console.error("osm.bin", e)); // the map is optional: buildings load without it

  let done = 0;
  const dist = (id: string) => Math.hypot(...layout.buildings[id].center);
  const jobs = [...entries].sort((a, b) => dist(a.id) - dist(b.id)).map((b) => async () => {
    try {
      const res = await loadBuilding(st, plans, tags, b, layout.buildings[b.id]);
      campus.add(res);
      if (dev) navGraph(b.id).then((g) => drawGraph(res, g), () => console.warn(b.id, "no graph"));
      scene.add(res.group);
      ui.set({ buildings: [...ui.get().buildings, { id: b.id, name: res.name }] });
    } catch (err) {
      console.error(b.id, err); // one bad file must not stop the campus from loading
    }
    redraw(); // also on failure: its ground patches may be in
    status(`Loading buildings ${++done} of ${entries.length}`);
  });
  await pool(jobs, 6); // browsers open 6 connections per host on HTTP/1.1
  finder = null; // a route asked for while loading only knew the buildings in by then
  if (dev) navGraph("campus").then(drawCampus, () => console.warn("no campus graph"));
  const missing = index.buildings.length - entries.length;
  status("");
  tags.zoom(); // names for the buildings already in view
  if (missing) console.warn(`${missing} buildings missing from layout.json`);
  // after the floors (room search needs them); the models are small, so all load
  await Promise.all([plans.loadRasters(), loadProps().catch((e) => console.error("props.json", e)), loadExteriors(map).catch((e) => console.error("models.json", e))]);
}

bind({
  search,
  pickRoom: (r) => { if ("kind" in r) return goToPoi(r); const s = campus.resolve(r); if (s) goToRoom(...s); },
  route: routeTo,
  clearRoute,
  clearPlace: () => (tags.unpin(), ui.set({ place: null }), redraw()),
  selectBuilding: (id) => select(id),
  showFloor,
  setLayer,
  setExplode,
  setDrone: (on) => cam.go(on ? "drone" : "land"),
  setPlaying,
  scrub: (s) => walk && ((walk.s = s), place()),
  nextSpeed,
  setView: (v) => walk && cam.go(v),
});
// the overlay (React + Astryx) is its own chunk: the map starts loading without waiting for it
import("./ui/mount").then((m) => m.mountUI(app));
main().catch((e) => (console.error(e), ui.set({ loading: "", error: `The campus failed to load: ${e}` })));
