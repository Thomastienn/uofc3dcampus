import * as THREE from "three";
import { MapControls } from "three/addons/controls/MapControls.js";
import { CSS2DObject, CSS2DRenderer } from "three/addons/renderers/CSS2DRenderer.js";
import type { BBox, BuildingFile, CampusIndex, Floor, Primitive } from "../../schema/floorplan";
import { drawFloor } from "./drawFloor";
import { Batch, CONTEXT, FURNITURE, rings, roles, unionBBox, type Xform } from "./geometry";
import "./style.css";

interface LayoutEntry {
  status: "placed" | "other_component" | "unplaced";
  component: number;
  center: [number, number];
  size: [number, number];
  residualM: number | null;
  nObs: number;
  floors: Record<string, Xform>;
}
interface Layout {
  buildings: Record<string, LayoutEntry>;
}

const STOREY = 4; // metres between levels at explode 1
const WALL_H = 1.2; // interior wall height, low so rooms stay readable from above
const SHELL_H = 3.6;
const BLOCK_H = 8; // context buildings with no floorplan

// ---------- scene ----------

const app = document.getElementById("app")!;
const renderer = new THREE.WebGLRenderer({ antialias: true, logarithmicDepthBuffer: true });
renderer.setPixelRatio(devicePixelRatio);
renderer.setSize(innerWidth, innerHeight);
app.append(renderer.domElement);
const labels = new CSS2DRenderer();
labels.setSize(innerWidth, innerHeight);
labels.domElement.className = "labels";
app.append(labels.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xeef1f4);
const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 1, 20000);
const controls = new MapControls(camera, labels.domElement);
controls.maxPolarAngle = Math.PI * 0.47;
scene.add(new THREE.HemisphereLight(0xffffff, 0x8a8f96, 2.2));
const sun = new THREE.DirectionalLight(0xffffff, 1.6);
sun.position.set(-300, 600, 200);
scene.add(sun);

const mats = {
  fill: new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }),
  line: new THREE.LineBasicMaterial({ vertexColors: true }),
  wall: new THREE.MeshLambertMaterial({ color: 0xe4e0d8, side: THREE.DoubleSide }),
  shell: new THREE.MeshLambertMaterial({ color: 0x7fa6c4, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false }),
  block: new THREE.MeshLambertMaterial({ color: 0xc9c9c9 }),
};
const ground = new THREE.Group();
scene.add(ground);

addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  labels.setSize(innerWidth, innerHeight);
});
renderer.setAnimationLoop(() => {
  controls.update();
  renderer.render(scene, camera);
  labels.render(scene, camera);
});

// ---------- building geometry ----------

interface BuiltFloor {
  id: string;
  level: string;
  order: number;
  /** Storeys above the ground floor (G1 if the building has one, else 01). */
  index: number;
  group: THREE.Group;
  x: Xform;
  region: BBox;
}
interface Built {
  id: string;
  name: string;
  file: string;
  entry: LayoutEntry;
  group: THREE.Group;
  floors: BuiltFloor[];
}

/** Order 0 is G1; without a G1, floor 01 is the ground floor. */
const levelIndex = (order: number, hasG: boolean) => (order >= 1 && !hasG ? order - 1 : order);
const white = (c: number[] | null) => !!c && c.every((v) => v > 0.99);
const within = (b: BBox, r: BBox) => b[0] >= r[0] && b[1] >= r[1] && b[2] <= r[2] && b[3] <= r[3];
const pad = (b: BBox, m: number): BBox => [b[0] - m, b[1] - m, b[2] + m, b[3] + m];
/** Object3D.add() with no arguments logs an error, so skip empty batches. */
const addAll = (parent: THREE.Object3D, objs: THREE.Object3D[]) => objs.length && parent.add(...objs);
const GROUND_Y: Record<string, number> = { property_boundary: -0.5, parking: -0.4, road: -0.35, sidewalk: -0.3 };

/** Footprint bbox of a floor (page pt), or null for raster-only pages. */
function footprint(floor: Floor): BBox | null {
  const ids = new Set(floor.features.filter((f) => f.kind === "building_footprint" || f.kind === "floor_outline").flatMap((f) => f.shapeIds));
  return ids.size ? unionBBox(floor, ids) : null;
}

/** Primitives that belong to this building's plan (no basemap, no map furniture). */
function planFilter(floor: Floor) {
  const role = roles(floor);
  const fp = footprint(floor);
  const area = fp && pad(fp, 10);
  return (p: Primitive) => {
    const r = role.get(p.id) ?? "";
    if (CONTEXT.has(r) || r === "annotation" || r === "building_footprint" || FURNITURE.test(p.layer)) return false;
    return r !== "" || !area || within(p.bbox, area);
  };
}

let placedBoxes: BBox[] = []; // world metres, for hiding basemap copies of buildings we draw ourselves
const blockKeys = new Set<string>();

function addGround(floor: Floor, x: Xform, placedIds: Set<string>) {
  const role = roles(floor);
  const g = new Batch(x), blocks = new Batch(x);
  const neighbours = new Map(floor.features.filter((f) => f.kind === "neighbour_building").flatMap((f) => f.shapeIds.map((i) => [i, f] as const)));
  for (const p of floor.primitives) {
    const r = role.get(p.id) ?? "";
    if (p.kind !== "path" || !CONTEXT.has(r)) continue;
    const rs = rings(p.commands);
    if (r === "neighbour_building") {
      const f = neighbours.get(p.id)!;
      if (f.refBuildingId && placedIds.has(f.refBuildingId)) continue;
      const [cx, cz] = [x.origin[0] + ((p.bbox[0] + p.bbox[2]) / 2) * x.mpp, x.origin[1] + ((p.bbox[1] + p.bbox[3]) / 2) * x.mpp];
      if (placedBoxes.some((b) => cx > b[0] && cx < b[2] && cz > b[1] && cz < b[3])) continue;
      const key = `${Math.round(cx / 4)},${Math.round(cz / 4)}`; // same block seen from several pages
      if (blockKeys.has(key) || !p.fill) continue;
      blockKeys.add(key);
      for (const ring of rs) blocks.walls(ring, 0, BLOCK_H);
      blocks.fill(rs, BLOCK_H, p.fill);
      continue;
    }
    if (p.fill && p.fillOpacity > 0) g.fill(rs, GROUND_Y[r] ?? -0.45, p.fill);
    if (p.stroke) g.stroke(rs, -0.25, p.stroke);
  }
  addAll(ground, [...g.build(mats.fill, mats.line, mats.wall), ...blocks.build(mats.fill, mats.line, mats.block)]);
}

async function rasterPlane(floor: Floor, x: Xform, region: BBox, maxPx: number, y: number, skip: (p: Primitive) => boolean, keyWhite = false) {
  const canvas = await drawFloor(floor, region, maxPx, skip);
  if (keyWhite) {
    const ctx = canvas.getContext("2d")!;
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const px = img.data;
    for (let i = 0; i < px.length; i += 4) if (px[i] > 240 && px[i + 1] > 240 && px[i + 2] > 240) px[i + 3] = 0;
    ctx.putImageData(img, 0, 0);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const [x0, y0, x1, y1] = region;
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry((x1 - x0) * x.mpp, (y1 - y0) * x.mpp),
    new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.02, side: THREE.DoubleSide }),
  );
  m.rotation.x = -Math.PI / 2; // plane +y (page top) -> world -z (north)
  m.position.set(x.origin[0] + ((x0 + x1) / 2) * x.mpp, y, x.origin[1] + ((y0 + y1) / 2) * x.mpp);
  return m;
}

function buildBuilding(d: BuildingFile, entry: LayoutEntry, file: string, placedIds: Set<string>): Built {
  const group = new THREE.Group();
  const floors: BuiltFloor[] = [];
  const sorted = [...d.floors].sort((a, b) => a.order - b.order);
  const groundFloor = sorted.find((f) => f.order >= 1) ?? sorted[0];
  for (const floor of sorted) {
    const x = entry.floors[floor.id];
    if (!x) continue;
    const fp = footprint(floor);
    const region = fp ? pad(fp, 15) : ([0, 0, ...floor.pageSize] as BBox);
    const fg = new THREE.Group();
    const index = levelIndex(floor.order, sorted.some((f) => f.order === 0));
    fg.position.y = index * STOREY;
    group.add(fg);
    floors.push({ id: floor.id, level: floor.level, order: floor.order, index, group: fg, x, region });
    if (floor === groundFloor) addGround(floor, x, placedIds);

    const keep = planFilter(floor);
    if (!fp && floor.spaces.length === 0) {
      // raster-only page: its walls are an image, so show a low-res lossless render instead of vectors
      rasterPlane(floor, x, region, 1024, 0.05, (p) => !keep(p), true).then((m) => fg.add(m));
      continue;
    }
    const role = roles(floor);
    const plan = new Batch(x), shell = new Batch(x);
    for (const p of floor.primitives) {
      if (p.kind !== "path" || !keep(p)) continue;
      const r = role.get(p.id) ?? "";
      if (r === "halo" || (r === "" && white(p.fill) && white(p.stroke))) continue; // label halos
      const rs = rings(p.commands);
      const y = r === "floor_outline" ? 0 : r === "space" ? 0.03 : 0.06;
      if (p.fill && p.fillOpacity > 0) plan.fill(rs, y, p.fill);
      if (p.stroke) plan.stroke(rs, 0.09, p.stroke);
      if (r === "floor_outline") for (const ring of rs) shell.walls(ring, 0, SHELL_H);
    }
    for (const s of floor.spaces) if (s.polygon.length > 2) plan.walls([...s.polygon, s.polygon[0]], 0, WALL_H);
    addAll(fg, plan.build(mats.fill, mats.line, mats.wall));
    for (const o of shell.build(mats.fill, mats.line, mats.shell)) fg.add(Object.assign(o, { name: "shell" }));
  }
  const top = Math.max(0, ...floors.map((f) => f.group.position.y)) + SHELL_H + 4;
  const tag = document.createElement("div");
  tag.className = "tag" + (entry.status === "placed" ? "" : " off");
  tag.textContent = d.id;
  tag.title = `${d.names.join(" / ")}${entry.status === "placed" ? "" : ` (${entry.status.replace("_", " ")}: position not on main campus map)`}`;
  const label = new CSS2DObject(tag);
  label.position.set(entry.center[0], top, entry.center[1]);
  group.add(label);
  tag.addEventListener("click", () => select(d.id));
  return { id: d.id, name: d.names[0] ?? d.id, file, entry, group, floors };
}

// ---------- UI ----------

const ui = document.createElement("aside");
ui.className = "panel";
ui.innerHTML = `
  <h1>Campus preview</h1>
  <p class="status" aria-live="polite">Loading…</p>
  <label>Building <select id="b"><option value="">Whole campus</option></select></label>
  <label>Floor <select id="f" disabled><option value="">All floors</option></select></label>
  <label>Floor spacing <input id="ex" type="range" min="1" max="4" step="0.1" value="1"></label>
  <fieldset>
    <label><input type="checkbox" id="tg" checked> Ground</label>
    <label><input type="checkbox" id="tw" checked> Walls</label>
    <label><input type="checkbox" id="ts" checked> Shells</label>
    <label><input type="checkbox" id="tl" checked> Labels</label>
  </fieldset>
  <p class="hint">Drag to pan, right-drag to orbit, scroll to zoom. Pick a floor to see its full plan with room numbers.</p>`;
app.append(ui);
const $ = <T extends HTMLElement>(id: string) => ui.querySelector<T>("#" + id)!;
const status = ui.querySelector<HTMLElement>(".status")!;
const bSel = $<HTMLSelectElement>("b"), fSel = $<HTMLSelectElement>("f");

const built = new Map<string, Built>();
let explode = 1;

function setVisible(name: string, on: boolean) {
  for (const b of built.values()) b.group.traverse((o) => o.name === name && (o.visible = on));
}
$<HTMLInputElement>("tg").onchange = (e) => (ground.visible = (e.target as HTMLInputElement).checked);
$<HTMLInputElement>("tw").onchange = (e) => setVisible("wall", (e.target as HTMLInputElement).checked);
$<HTMLInputElement>("ts").onchange = (e) => setVisible("shell", (e.target as HTMLInputElement).checked);
$<HTMLInputElement>("tl").onchange = (e) => labels.domElement.classList.toggle("hidden", !(e.target as HTMLInputElement).checked);
$<HTMLInputElement>("ex").oninput = (e) => {
  explode = +(e.target as HTMLInputElement).value;
  for (const b of built.values()) for (const f of b.floors) f.group.position.y = f.index * STOREY * explode;
};
bSel.onchange = () => select(bSel.value || null);
fSel.onchange = () => showFloor(fSel.value || null);

function look(center: THREE.Vector3, size: number) {
  controls.target.copy(center);
  camera.position.copy(center).add(new THREE.Vector3(0, size * 0.9, size * 0.7));
}

let current: Built | null = null;
let overlay: THREE.Mesh | null = null;
let hidden: THREE.Object3D[] = [];
let token = 0;

function select(id: string | null) {
  current = id ? built.get(id) ?? null : null;
  bSel.value = current?.id ?? "";
  fSel.innerHTML = `<option value="">All floors</option>` +
    (current?.floors ?? []).map((f) => `<option value="${f.id}">${f.level}</option>`).reverse().join("");
  fSel.disabled = !current;
  showFloor(null);
  if (current) {
    const { center, size } = current.entry;
    // raster floors use a guessed scale and can be far larger than the footprint, so frame what is drawn
    const drawn = current.floors.map((f) => Math.max(f.region[2] - f.region[0], f.region[3] - f.region[1]) * f.x.mpp);
    look(new THREE.Vector3(center[0], 0, center[1]), Math.max(...size, ...drawn, 60));
  }
}

async function showFloor(floorId: string | null) {
  const t = ++token;
  overlay?.removeFromParent();
  if (overlay) {
    (overlay.material as THREE.MeshBasicMaterial).map?.dispose();
    overlay.geometry.dispose();
  }
  overlay = null;
  for (const o of hidden) o.visible = true;
  hidden = [];
  ground.visible = $<HTMLInputElement>("tg").checked;
  const f = current?.floors.find((x) => x.id === floorId);
  if (!current || !f) return;
  fSel.value = f.id;
  const hide = (o: THREE.Object3D) => {
    if (o.visible) hidden.push(o);
    o.visible = false;
  };
  for (const o of current.floors) if (o.order > f.order) hide(o.group); // cut away floors above
  for (const c of f.group.children) if (c.name === "fill" || c.name === "line") hide(c);
  if (f.order < 1) ground.visible = false;
  status.textContent = `Rendering ${f.id}…`;
  const d: BuildingFile = await (await fetch("/" + current.file)).json();
  const floor = d.floors.find((x) => x.id === f.id)!;
  const keep = planFilter(floor);
  const m = await rasterPlane(floor, f.x, f.region, 4096, 0.12, (p) => !keep(p));
  if (t !== token) return m.geometry.dispose();
  overlay = m;
  f.group.add(m);
  status.textContent = `${current.name} — floor ${f.level}`;
}

// ---------- load ----------

async function main() {
  const [index, layout]: [CampusIndex, Layout] = await Promise.all([
    fetch("/campus.json").then((r) => r.json()),
    fetch("/layout.json").then((r) => r.json()),
  ]);
  const entries = index.buildings.filter((b) => layout.buildings[b.id]);
  const placed = entries.filter((b) => layout.buildings[b.id].status === "placed");
  const placedIds = new Set(placed.flatMap((b) => b.ids));
  placedBoxes = placed.map((b) => {
    const { center: [x, z], size: [w, h] } = layout.buildings[b.id];
    return [x - w / 2, z - h / 2, x + w / 2, z + h / 2];
  });
  const xs = placed.map((b) => layout.buildings[b.id].center);
  const span = Math.max(...xs.map((c) => Math.hypot(c[0], c[1])), 200);
  look(new THREE.Vector3(0, 0, 0), span * 1.4);

  let done = 0;
  const queue = [...entries];
  const worker = async () => {
    for (let b; (b = queue.shift()); ) {
      try {
        const d: BuildingFile = await (await fetch("/" + b.file)).json();
        const res = buildBuilding(d, layout.buildings[b.id], b.file, placedIds);
        built.set(b.id, res);
        scene.add(res.group);
        bSel.append(new Option(`${b.id} — ${res.name}`, b.id));
      } catch (err) {
        console.error(b.id, err); // one bad file must not stop the campus from loading
      }
      status.textContent = `Loaded ${++done} / ${entries.length} buildings`;
    }
  };
  await Promise.all([worker(), worker(), worker()]);
  const missing = index.buildings.length - entries.length;
  status.textContent = `${built.size} buildings` + (missing ? `, ${missing} missing from layout.json` : "");
}

main().catch((e) => (status.textContent = `Failed to load: ${e}`));
