import * as THREE from "three";
import { MapControls } from "three/addons/controls/MapControls.js";
import { Line2 } from "three/addons/lines/Line2.js";
import { LineGeometry } from "three/addons/lines/LineGeometry.js";
import { LineMaterial } from "three/addons/lines/LineMaterial.js";
import { CSS2DObject, CSS2DRenderer } from "three/addons/renderers/CSS2DRenderer.js";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import type { BuildingModel, ModelManifest } from "../../schema/model";
import type { BBox, CampusIndex, Floor, NavGraph, NavNode, Prop } from "../../schema/floorplan";
import { SHELL_H, WALL_H, type LayoutEntry } from "./building";
import { apart } from "./declutter";
import { drawFloor } from "./drawFloor";
import { droneStep } from "./drone";
import { doneLoading, loadExterior, loadGlb, setTextures } from "./exterior";
import { toWorld, wallQuads, type Xform } from "./geometry";
import { modelPosition } from "./model";
import { MAP_KINDS, type Marks } from "./osmGround";
import { terrain, type TerrainFile } from "./terrain";
import { merge, navigator } from "./nav";
import { stairPieces } from "./stair";
import { chase, heading, track, turnToward, type Track } from "./walk";
import "./style.css";

interface Layout {
  buildings: Record<string, LayoutEntry>;
}

const STOREY = 4; // metres between levels at explode 1
/** ?dev in the URL: draw the navigation graph (scripts/build_graph.py) over the plans. */
const dev = new URLSearchParams(location.search).has("dev");
const phone = matchMedia("(pointer: coarse)").matches;
// phones: 2048 px overlay (16 MB texture) instead of 4096 (64 MB)
const OVERLAY_PX = phone ? 2048 : 4096;
// raster-only floors in the campus view: 39 of them at 1024 px is ~170 MB of GPU memory, ~43 MB at 512
const RASTER_PX = phone ? 512 : 1024; // bakeRaster.ts SIZES bakes both

// ---------- scene ----------

const app = document.getElementById("app")!;
// cap the framebuffer: dpr 3 with MSAA costs ~100 MB on a phone, and phones are fill-bound, so 1.5 there, 2 elsewhere;
// MSAA off on phones (dpr 1.5 with MSAA rendered slower than dpr 2 without); desktops keep it below dpr 2
const dpr = Math.min(devicePixelRatio, phone ? 1.5 : 2);
// reversed depth keeps early-Z (log depth writes gl_FragDepth); three uses it when EXT_clip_control exists and keeps log depth otherwise
const renderer = new THREE.WebGLRenderer({ antialias: !phone && dpr < 2, reversedDepthBuffer: true, logarithmicDepthBuffer: true });
renderer.setPixelRatio(dpr);
renderer.setSize(innerWidth, innerHeight);
// the scene is static, so the sun's shadow map renders only when exteriors load or toggle, not every frame
renderer.shadowMap.enabled = true;
renderer.shadowMap.autoUpdate = false;
// Neutral keeps colours close to sRGB but stops sunlit faces clipping to white
renderer.toneMapping = THREE.NeutralToneMapping;
app.append(renderer.domElement);
const labels = new CSS2DRenderer();
labels.setSize(innerWidth, innerHeight);
labels.domElement.className = "labels";
app.append(labels.domElement);

const scene = new THREE.Scene();
// sky gradient: blue overhead fading to the haze colour at the horizon; fog uses the same haze colour
const HAZE = 0xeef1f4;
const sky = document.createElement("canvas");
sky.width = 2;
sky.height = 256;
const skyCtx = sky.getContext("2d")!;
const grad = skyCtx.createLinearGradient(0, 0, 0, 256);
grad.addColorStop(0, "#b9d3ec");
grad.addColorStop(1, "#eef1f4");
skyCtx.fillStyle = grad;
skyCtx.fillRect(0, 0, 2, 256);
const skyTex = new THREE.CanvasTexture(sky);
skyTex.colorSpace = THREE.SRGBColorSpace;
scene.background = skyTex;
// the sky also lights the PBR exteriors, so metal and glass reflect it instead of black; prefiltered once at startup
const envTex = skyTex.clone();
envTex.mapping = THREE.EquirectangularReflectionMapping;
scene.environment = new THREE.PMREMGenerator(renderer).fromEquirectangular(envTex).texture;
scene.environmentIntensity = 0.4; // the hemisphere light already gives the ambient; this mostly adds reflections
// distances are set from the campus size in main(); set here so every material compiles with fog
const fog = new THREE.Fog(HAZE, 1e4, 2e4);
scene.fog = fog;
const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 1, 20000);
const controls = new MapControls(camera, labels.domElement);
controls.maxPolarAngle = Math.PI * 0.47;
// warm sun, cool sky fill: lit faces read warm and shaded faces cool, like daylight
scene.add(new THREE.HemisphereLight(0xe3eefa, 0x8f8a80, 2.2));
const sun = new THREE.DirectionalLight(0xfff1dc, 1.6);
// ~38 degrees up: longer shadows show building height
sun.position.set(-300, 280, 200);
sun.castShadow = true;
sun.shadow.mapSize.setScalar(phone ? 1024 : 2048);
sun.shadow.bias = -0.0005;
sun.shadow.radius = 2; // soft edges: PCF takes 5 taps whatever the radius, so this is free
scene.add(sun);
/** Fit the sun's shadow camera to a square of half-size r around the origin. */
function fitShadow(r: number) {
  sun.position.setLength(r * 2);
  Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: r * 4 });
  sun.shadow.camera.updateProjectionMatrix();
  if (ground3d.flat) shadowCatcher.scale.setScalar(r * 2);
}
// ground fills are unlit (MeshBasicMaterial), so a transparent plane above them shows the shadows (the terrain mesh, once loaded)
const shadowCatcher = new THREE.Mesh<THREE.BufferGeometry>(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.3 }));
shadowCatcher.position.y = 0.03;
shadowCatcher.receiveShadow = true;
scene.add(shadowCatcher);
/** Ground heights (data/terrain.json from scripts/fetch_terrain.py), loaded first in main(); flat until then or without the file. */
let ground3d = terrain();
/** Ground-floor y of a building: measured, else the ground at its centre (buildings past the terrain grid, stations). */
const baseY = (code: string, x: number, z: number) => ground3d.base(code) ?? ground3d.y(x, z);
/** Lay the shadow catcher on the terrain, 0.03 m up like the flat one. */
function catchOnTerrain() {
  const { pos, index } = ground3d.mesh();
  const g = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(pos, 3)).setIndex(index);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  shadowCatcher.geometry.dispose();
  shadowCatcher.geometry = g;
  // the land as a solid surface just under the map fills (lowest at -0.95), so a gap shows the hillside, not what is under it
  const hills = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: (land.material as THREE.MeshBasicMaterial).color }));
  hills.position.y = -1;
  ground.add(hills);
}

const mats = {
  fill: new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }),
  line: new THREE.LineBasicMaterial({ vertexColors: true }),
  wall: new THREE.MeshLambertMaterial({ color: 0xe4e0d8, side: THREE.DoubleSide }),
  // single pass: three draws transparent DoubleSide twice (back faces, then front); at opacity 0.16 the order does not show
  shell: new THREE.MeshLambertMaterial({ color: 0x7fa6c4, transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false, forceSinglePass: true }),
  block: new THREE.MeshLambertMaterial({ color: 0xc9c9c9 }),
};
const ground = new THREE.Group();
scene.add(ground);
// base land under the per-building ground patches, so gaps between them don't show the sky; drawn first without depth, so no z-fighting.
// Coloured as unmapped ground (verges, lawns the map has no area for), not the haze, so a gap does not look like a hole
const land = new THREE.Mesh(new THREE.PlaneGeometry(4e4, 4e4).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xd9dfcc, depthWrite: false }));
land.renderOrder = -1;
ground.add(land);

/** Render on demand: anything that changes the picture sets this; camera moves also come from controls.update(). */
let dirty = true;
const redraw = () => (dirty = true);
// the controls' input handlers call update() themselves, so the loop's update() can miss their moves
controls.addEventListener("change", redraw);
addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  labels.setSize(innerWidth, innerHeight);
  redraw();
});
/** Camera move in progress (see look); user input cancels it. */
let flight: { t0: number; ms: number; p0: THREE.Vector3; q0: THREE.Vector3; p1: THREE.Vector3; q1: THREE.Vector3 } | null = null;
controls.addEventListener("start", () => (flight = null));
let lastFrame = performance.now();
renderer.setAnimationLoop((now) => {
  const dt = (now - lastFrame) / 1000;
  if (walk?.playing) play(dt);
  if (drone && held.size) fly(Math.min(dt, 0.1)); // capped like play(): no jump after a background tab
  if (follow) chaseCam(Math.min(dt, 0.1));
  lastFrame = now;
  if (flight && !human && !follow) {
    const t = Math.min(1, (performance.now() - flight.t0) / flight.ms);
    const e = t * t * (3 - 2 * t); // smoothstep
    camera.position.lerpVectors(flight.p0, flight.p1, e);
    controls.target.lerpVectors(flight.q0, flight.q1, e);
    if (t === 1) flight = null;
    dirty = true;
  }
  // in walk, follow and drone view the camera is placed by place() / chaseCam() / fly(); controls.update() would turn it back to the map target
  if (!(!human && !follow && !drone && controls.update()) && !dirty) return;
  dirty = false; // before rendering, so a change made during the render still gets a frame
  if (restack) restackProps();
  doorDetail();
  renderer.render(scene, camera);
  labels.render(scene, camera);
  declutter();
});

/** Room tags that would overlap a nearer one are hidden; the labels renderer gives nearer tags a higher z-index. */
function declutter() {
  const els = [...labels.domElement.querySelectorAll<HTMLElement>(".tag.room")].filter((e) => e.style.display !== "none")
    .sort((a, b) => +b.style.zIndex - +a.style.zIndex);
  const keep = apart(els.map((e) => e.getBoundingClientRect()));
  els.forEach((e, i) => (e.style.visibility = keep[i] ? "" : "hidden"));
}

// ---------- building geometry (baked offline by bake.ts) ----------

/** One mesh in a .bin file; see bake.ts. */
interface Part {
  name: string;
  mat: keyof typeof mats;
  len: number;
  pos: number;
  col?: number;
  o: [number, number, number];
  s: [number, number, number];
}
interface BinFloor {
  id: string;
  level: string;
  order: number;
  index: number;
  x: Xform;
  region: BBox;
  raster: boolean;
  parts: Part[];
  rooms: Room[];
}
interface BuiltFloor {
  id: string;
  level: string;
  order: number;
  /** Storeys above the ground floor (G1 if the building has one, else 01). */
  index: number;
  group: THREE.Group;
  x: Xform;
  region: BBox;
  rooms: Room[];
  /** Room number tags, made when the building is first selected (roomTags). */
  tags?: THREE.Group;
}
/** Labelled space: [label, world x, world z, space id = NavGraph node id]. */
type Room = [string, number, number, string];
interface Built {
  id: string;
  name: string;
  entry: LayoutEntry;
  group: THREE.Group;
  floors: BuiltFloor[];
}

/** Object3D.add() with no arguments logs an error, so skip empty batches. */
const addAll = (parent: THREE.Object3D, objs: THREE.Object3D[]) => objs.length && parent.add(...objs);
/** The GPU has the data once uploaded: drop the JS copy (halves geometry RAM). */
function release(this: { array: unknown }) {
  this.array = null;
}

function mesh(buf: ArrayBuffer, body: number, p: Part): THREE.Object3D {
  const g = new THREE.BufferGeometry();
  const pos = new Int16Array(buf, body + p.pos, p.len);
  const wall = p.mat === "wall" || p.mat === "shell" || p.mat === "block";
  g.setAttribute("position", new THREE.BufferAttribute(wall ? wallQuads(pos) : pos, 3, true)); // int16, mesh transform restores metres
  if (p.col !== undefined) g.setAttribute("color", new THREE.BufferAttribute(new Uint8Array(buf, body + p.col, p.len), 3, true));
  if (wall) g.computeVertexNormals();
  g.computeBoundingSphere(); // frustum culling needs it, and positions are gone after upload
  for (const a of Object.values(g.attributes)) (a as THREE.BufferAttribute).onUpload(release);
  const o = p.mat === "line" ? new THREE.LineSegments(g, mats.line) : new THREE.Mesh(g, mats[p.mat]);
  o.castShadow = p.mat === "block";
  o.position.fromArray(p.o);
  o.scale.fromArray(p.s);
  return Object.assign(o, { name: p.name });
}

type FloorPrims = Pick<Floor, "primitives" | "clips">;
const floorPrims = async (id: string): Promise<FloorPrims> => (await fetch(`/floors/${id}.json`)).json();

// raster-only floors, painted and keyed at bake time by bakeRaster.ts; decoded off the main thread
const rasterPng = new THREE.ImageBitmapLoader().setOptions({ imageOrientation: "flipY", premultiplyAlpha: "none" });

function rasterPlane(img: HTMLCanvasElement | ImageBitmap, x: Xform, region: BBox, y: number) {
  const tex = new THREE.CanvasTexture(img);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  // uploaded: free the canvas backing store / decoded bitmap
  tex.onUpdate = () => (img instanceof ImageBitmap ? img.close() : (img.width = img.height = 0));
  const [x0, y0, x1, y1] = region;
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry((x1 - x0) * x.mpp, (y1 - y0) * x.mpp),
    new THREE.MeshBasicMaterial({ map: tex, alphaTest: 0.02, side: THREE.DoubleSide }),
  );
  m.rotation.set(-Math.PI / 2, 0, -(x.rot ?? 0)); // plane +y (page top) -> world -z (north), then the page's rotation
  const [cx, cz] = toWorld(x, (x0 + x1) / 2, (y0 + y1) / 2);
  m.position.set(cx, y, cz);
  return m;
}

/** Raster-only floors, drawn after all vector geometry is in so they do not delay the first view. */
const rasterJobs: (() => Promise<unknown>)[] = [];

/** Fetch a baked .bin (bake.ts): the buffer, its parsed header and where the geometry starts. */
async function readBin<H>(url: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: ${res.status} (run npm run bake)`);
  const buf = await new Response(res.body!.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer(); // bake.ts gzips
  const n = new DataView(buf).getUint32(0, true);
  const head: H = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n)));
  return { buf, head, body: 4 + n };
}

/** Bus stop, station and car park tags (bake.ts marks); `near` is the camera distance (m) below which a tag shows. */
const pois = new THREE.Group();
scene.add(pois);
const at = new THREE.Vector3();
const zoomTags = () => {
  for (const o of pois.children) o.visible = camera.position.distanceTo(o.position) < o.userData.near;
  // room tags sit in floor groups: their world y is the building's plus the floor's (at the current floor spacing)
  for (const f of current?.floors ?? []) for (const o of f.tags?.children ?? [])
    o.visible = camera.position.distanceTo(at.set(o.position.x, current!.group.position.y + f.group.position.y, o.position.z)) < o.userData.near;
};
controls.addEventListener("change", zoomTags);

/** Instanced meshes (map, props) are split into CELL-metre squares, each with its own bounding sphere, so the camera culls the squares it cannot see. */
const CELL = 300;
const cell = (x: number, z: number) => `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;

/** OpenStreetMap ground under the plans (grass, roads, water...), its trees, parked cars, bus stops, trains and street furniture,
 *  instanced per map square. */
async function loadMap() {
  const { buf, head, body } = await readBin<{ ground: Part[]; trees: number[]; cars: number[]; marks: Marks; props?: Record<string, number[]> }>("/bin/osm.bin");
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
  const instance = (geo: THREE.BufferGeometry, mat: THREE.Material, at: { x: number; z: number; turn: number; size?: number; color?: THREE.Color }[]) => {
    const cells = new Map<string, typeof at>();
    for (const a of at) {
      const k = cell(a.x, a.z);
      if (!cells.has(k)) cells.set(k, []);
      cells.get(k)!.push(a);
    }
    for (const list of cells.values()) {
      const im = new THREE.InstancedMesh(geo, mat, list.length);
      list.forEach(({ x, z, turn, size = 1, color }, i) => {
        m.position.set(x, ground3d.y(x, z) - 0.5, z);
        m.rotation.y = turn;
        m.scale.setScalar(size);
        m.updateMatrix();
        im.setMatrixAt(i, m.matrix);
        if (color) im.setColorAt(i, color);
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
  // body painted white so the instance colour tints it; the dark cabin reads as windows
  const car = mergeGeometries([
    paint(new THREE.BoxGeometry(4.4, 0.8, 1.8).translate(0, 0.55, 0), 0xffffff),
    paint(new THREE.BoxGeometry(2.4, 0.65, 1.6).translate(-0.2, 1.27, 0), 0x3a4048),
  ]);
  const paints = [0xf2f2f2, 0x1e1f22, 0xa9adb3, 0x6b6f75, 0x9c2a2a, 0x2c4a7a].map((h) => new THREE.Color(h));
  instance(car, new THREE.MeshLambertMaterial({ vertexColors: true }), Array.from({ length: head.cars.length / 3 }, (_, i) => {
    const [x, z, turn] = head.cars.slice(3 * i, 3 * i + 3);
    return { x, z, turn, color: paints[Math.floor(Math.abs(Math.sin(x * 12.9898 + z * 78.233)) * paints.length)] }; // stable per car
  }));
  // bus stops face the road (local +z): a glass shelter with its sign where OSM has shelter=yes, a pole sign elsewhere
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
    paint(new THREE.BoxGeometry(2.2, 0.08, 0.4).translate(0, 0.45, -0.45), 0x8a6a4a), // bench
    ...sign().map((g) => g.translate(2.4, 0, 0.3)),
  ]);
  const lambert = new THREE.MeshLambertMaterial({ vertexColors: true });
  const { stops, stations, lots, trains } = head.marks;
  instance(shelter, lambert, stops.filter((s) => s.shelter));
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
    m.position.set(s.x, ground3d.y(s.x, s.z) - 0.5, s.z);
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
  const tag = (cls: string, text: string, x: number, y: number, z: number, near: number, routes?: string | null) => {
    const el = document.createElement("div");
    el.className = `tag poi ${cls}`;
    el.textContent = text;
    if (routes) {
      el.title = `Routes ${routes}`;
      el.append(Object.assign(document.createElement("small"), { textContent: routes }));
    }
    const o = new CSS2DObject(el);
    o.position.set(x, ground3d.y(x, z) + y, z);
    o.userData.near = near;
    pois.add(o);
  };
  for (const s of stops) tag("stop", s.name, s.x, 3.5, s.z, 320, s.routes);
  for (const l of lots) tag("lot", l.name, l.x, 1, l.z, 420);
  for (const s of stations) tag("station", s.name, s.x, 6, s.z, Infinity);
  zoomTags();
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
  // trains: models/_transit/ctrain.glb (copied by models.ts), one car along local +x, three cars per train
  const train = await loadGlb("/models/_transit/ctrain.glb").catch((e) => console.warn("no train model", e));
  const car1 = train?.getObjectByProperty("isMesh", true) as THREE.Mesh | undefined;
  if (!car1) return;
  train!.updateMatrixWorld();
  const geo = car1.geometry.clone().applyMatrix4(car1.matrixWorld);
  geo.computeBoundingBox();
  const len = geo.boundingBox!.max.x - geo.boundingBox!.min.x;
  instance(geo, car1.material as THREE.Material, trains.flatMap((t) => [-1, 0, 1].map((k) => ({ ...t, x: t.x + Math.cos(t.turn) * k * len, z: t.z - Math.sin(t.turn) * k * len }))));
  renderer.shadowMap.needsUpdate = true;
  redraw();
}

async function loadBuilding(b: CampusIndex["buildings"][number], entry: LayoutEntry): Promise<Built> {
  const { buf, head, body } = await readBin<{ ground: Part[]; floors: BinFloor[] }>(`/bin/${b.id}.bin`);
  const y = baseY(b.id, entry.center[0], entry.center[1]);
  const pad = new THREE.Group(); // the plan's ground (roads, neighbours) at the building's ground floor
  pad.position.y = y;
  addAll(pad, head.ground.map((p) => mesh(buf, body, p)));
  ground.add(pad);
  const group = new THREE.Group();
  group.position.y = y;
  const floors = head.floors.map(({ parts, raster, ...f }): BuiltFloor => {
    const fg = new THREE.Group();
    fg.position.y = f.index * STOREY;
    group.add(fg);
    addAll(fg, parts.map((p) => mesh(buf, body, p)));
    // raster-only page: its walls are an image, so show a low-res lossless render instead of vectors
    if (raster)
      rasterJobs.push(() => rasterPng.loadAsync(`/floor_png/${RASTER_PX}/${f.id}.png`).then((b) => (fg.add(rasterPlane(b, f.x, f.region, 0.05)), redraw()), (e) => console.error(f.id, e)));
    return { ...f, group: fg };
  });
  const top = Math.max(0, ...floors.map((f) => f.group.position.y)) + SHELL_H + 4;
  const tag = document.createElement("div");
  tag.className = "tag" + (entry.status === "placed" ? "" : " off");
  tag.textContent = tag.dataset.id = b.id;
  tag.title = `${b.names.join(" / ")}${entry.status === "placed" ? "" : ` (${entry.status.replace("_", " ")}: position not on main campus map)`}`;
  const label = new CSS2DObject(tag);
  label.position.set(entry.center[0], top, entry.center[1]);
  group.add(label);
  return { id: b.id, name: b.names[0] ?? b.id, entry, group, floors };
}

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
  for (const f of [...built.values()].flatMap((b) => b.floors)) {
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
      if (!f.group.visible || exteriors.get(f.id.split("/")[0])?.visible) return; // cut away by showFloor, or unseen
      const o = 16 * n++;
      a.set(base.subarray(16 * i, 16 * i + 16), o);
      if (stretch) for (const k of [1, 5, 9, 13]) a[o + k] *= explode;
      a[o + 13] += f.group.parent!.position.y + f.group.position.y; // building ground + floor
    });
    ims[0].instanceMatrix.needsUpdate = true;
    for (const im of ims) (im.count = n), im.computeBoundingSphere();
  }
}

/** Run async tasks, n at a time. */
const pool = (tasks: (() => Promise<unknown>)[], n: number) =>
  Promise.all(Array.from({ length: n }, async () => {
    for (let t; (t = tasks.shift()); ) await t();
  }));

// ---------- UI ----------

const ui = document.createElement("aside");
ui.className = "panel";
// phones: the panel starts folded to its title row so the map stays visible
const narrow = matchMedia("(max-width: 560px)");
ui.innerHTML = `
  <details id="pd"${narrow.matches ? "" : " open"}>
  <summary><h1>Campus preview</h1><span class="status" aria-live="polite">Loading…</span></summary>
  <div class="body">
  <label>Room <input id="q" type="search" placeholder="e.g. AD 100A" autocomplete="off"></label>
  <ul class="results" id="r"></ul>
  <label>Route to <input id="q2" type="search" placeholder="destination room" autocomplete="off"></label>
  <ul class="results" id="r2"></ul>
  <p class="status" id="rs" aria-live="polite"></p>
  <button id="dr" aria-pressed="false">Drone view</button>
  <p class="hint" id="dh" hidden>W A S D to fly, Space or E up, Q or C down, hold Shift to slow down. Right-drag to look, scroll to jump forward or back. Esc to land.</p>
  <label>Building <select id="b"><option value="">Whole campus</option></select></label>
  <label>Floor <select id="f" disabled><option value="">All floors</option></select></label>
  <label>Floor spacing <input id="ex" type="range" min="1" max="4" step="0.1" value="1"></label>
  <fieldset>
    <label><input type="checkbox" id="tg" checked> Ground</label>
    <label><input type="checkbox" id="tw" checked> Walls</label>
    <label><input type="checkbox" id="ts" checked> Shells</label>
    <label><input type="checkbox" id="tl" checked> Labels</label>
    <label><input type="checkbox" id="tm" checked> Exteriors</label>
    <label><input type="checkbox" id="tt" checked> Textures</label>
    ${dev ? `<label><input type="checkbox" id="tn" checked> Graph</label>` : ""}
  </fieldset>
  <details><summary>Map key</summary><div class="nav">${Object.values(MAP_KINDS)
    .map((k) => `<span><i style="background:#${k.color.toString(16).padStart(6, "0")};box-shadow:inset 0 0 0 1px #0003"></i>${k.label}</span>`).join("")}</div></details>
  ${dev ? `<div class="nav" id="nl"></div><p class="status" id="nc"></p>` : ""}
  <p class="hint">${phone ? "Drag to pan, two fingers to zoom and turn." : "Drag to pan, right-drag to orbit, scroll to zoom."} Pick a floor to see its full plan with room numbers. Pick a room, then a destination to see the route.</p>
  </div>
  </details>`;
app.append(ui);
const $ = <T extends HTMLElement>(id: string) => ui.querySelector<T>("#" + id)!;
const status = ui.querySelector<HTMLElement>(".status")!;
const bSel = $<HTMLSelectElement>("b"), fSel = $<HTMLSelectElement>("f");

const built = new Map<string, Built>();
/** Exterior models by building code; buildings without one show only their floors and shells. */
const exteriors = new Map<string, THREE.Object3D>();
let explode = 1;

function setVisible(name: string, on: boolean) {
  for (const b of built.values()) b.group.traverse((o) => o.name === name && (o.visible = on));
  redraw();
}
$<HTMLInputElement>("tg").onchange = (e) => ((ground.visible = (e.target as HTMLInputElement).checked), redraw());
$<HTMLInputElement>("tw").onchange = (e) => setVisible("wall", (e.target as HTMLInputElement).checked);
$<HTMLInputElement>("ts").onchange = (e) => setVisible("shell", (e.target as HTMLInputElement).checked);
$<HTMLInputElement>("tl").onchange = (e) => labels.domElement.classList.toggle("hidden", !(e.target as HTMLInputElement).checked);
$<HTMLInputElement>("tm").onchange = () => showExteriors();
$<HTMLInputElement>("tt").onchange = () => { for (const o of exteriors.values()) setTextures(o, $<HTMLInputElement>("tt").checked); redraw(); };
$<HTMLInputElement>("ex").oninput = (e) => {
  explode = +(e.target as HTMLInputElement).value;
  for (const b of built.values()) for (const f of b.floors) f.group.position.y = f.index * STOREY * explode;
  for (const v of navLinks) v.scale.y = explode;
  restack = true;
  restackCampus?.();
  restackRoute();
  place();
  zoomTags();
  redraw();
};
if (dev) $<HTMLInputElement>("tn").onchange = (e) => setVisible("nav", (e.target as HTMLInputElement).checked);
bSel.onchange = () => select(bSel.value || null);
fSel.onchange = () => showFloor(fSel.value || null);

/** Frame `center` from above; ms > 0 flies there instead of jumping. */
function look(center: THREE.Vector3, size: number, ms = 0) {
  const pos = center.clone().add(new THREE.Vector3(0, size * 0.9, size * 0.7));
  flight = ms ? { t0: performance.now(), ms, p0: camera.position.clone(), q0: controls.target.clone(), p1: pos, q1: center.clone() } : null;
  if (ms) return;
  controls.target.copy(center);
  camera.position.copy(pos);
}

let current: Built | null = null;
let overlay: THREE.Mesh | null = null;
let hidden: THREE.Object3D[] = [];
let token = 0;

/** Exteriors on in the campus view; the selected building's is hidden so its floors show. */
function showExteriors() {
  const on = $<HTMLInputElement>("tm").checked;
  // in walk view, also the one the walker is in: from inside, its model would wall them in
  for (const [code, o] of exteriors) o.visible = on && code !== current?.id && !(human && code === walkIn);
  restack = true;
  renderer.shadowMap.needsUpdate = true;
  redraw();
}

function select(id: string | null, frame = true) {
  current = id ? built.get(id) ?? null : null;
  if (current) roomTags(current);
  showExteriors();
  bSel.value = current?.id ?? "";
  fSel.innerHTML = `<option value="">All floors</option>` +
    (current?.floors ?? []).map((f) => `<option value="${f.id}">${f.level}</option>`).reverse().join("");
  fSel.disabled = !current;
  showFloor(null);
  if (current && frame) {
    const { center, size } = current.entry;
    // raster floors can be larger than the footprint, so frame what is drawn
    const drawn = current.floors.map((f) => Math.max(f.region[2] - f.region[0], f.region[3] - f.region[1]) * f.x.mpp);
    look(new THREE.Vector3(center[0], current.group.position.y, center[1]), Math.max(...size, ...drawn, 60));
  }
}

async function showFloor(floorId: string | null) {
  const t = ++token;
  redraw(); // for the sync changes below; the overlay redraws when it arrives
  overlay?.removeFromParent();
  if (overlay) {
    (overlay.material as THREE.MeshBasicMaterial).map?.dispose();
    overlay.geometry.dispose();
  }
  overlay = null;
  pin.removeFromParent();
  for (const o of hidden) o.visible = true;
  hidden = [];
  ground.visible = $<HTMLInputElement>("tg").checked;
  const f = current?.floors.find((x) => x.id === floorId);
  // the picked floor's room tags only: floors below it stay drawn, and tags show through floors
  for (const b of built.values()) for (const o of b.floors) if (o.tags) o.tags.visible = b === current && (!f || o === f);
  zoomTags();
  if (dev) navCount(f?.id);
  restack = true; // props follow their floors' visibility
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
  const m = rasterPlane(await drawFloor(await floorPrims(f.id), f.region, OVERLAY_PX), f.x, f.region, 0.12);
  if (t !== token) return m.geometry.dispose();
  overlay = m;
  f.group.add(m);
  redraw();
  status.textContent = `${current.name} — floor ${f.level}`;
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
  $("nl").innerHTML = ([["corridor", "Corridor"], ["door", "Door"], ["space", "Room"], ["stair", "Stair"], ["elevator", "Elevator"],
    ["exit", "Exit"], ["outdoor", "Outdoor"], ["building_link", "Bridge/tunnel"]] as const)
    .map(([k, t]) => `<span><i style="background:${css(navColor[k])}"></i>${t}</span>`).join("") +
    `<span><i style="background:${css(NAV_CUT)}"></i>Cut off</span>`;

/** Per building, per floor: node, edge and cut-off counts. A stair/elevator link counts on its lower floor. */
const navStats = new Map<string, Map<string, { nodes: number; edges: number; cut: number }>>();

function navCount(floorId?: string) {
  const floors = current ? [...(navStats.get(current.id)?.values() ?? [])] : [...navStats.values()].flatMap((m) => [...m.values()]);
  const one = floorId && current ? navStats.get(current.id)?.get(floorId) : undefined;
  const pick = floorId ? (one ? [one] : []) : floors;
  const sum = (k: "nodes" | "edges" | "cut") => pick.reduce((a, f) => a + f[k], 0).toLocaleString();
  const where = current ? `${current.id}${floorId ? ` floor ${current.floors.find((f) => f.id === floorId)?.level}` : ""}` : `Campus (${navStats.size} buildings)`;
  $("nc").textContent = `${where}: ${sum("nodes")} nodes · ${sum("edges")} edges · ${sum("cut")} cut off`;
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
    stat((floors.get(a.floorId)?.index ?? 0) <= (floors.get(z.floorId)?.index ?? 0) ? a.floorId : z.floorId).edges++;
  }
  navStats.set(b.id, stats);
  navCount(current && fSel.value ? fSel.value : undefined);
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
    const ya = (floors.get(a.floorId)?.index ?? 0) * STOREY, yz = (floors.get(z.floorId)?.index ?? 0) * STOREY;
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
    v.scale.y = explode;
    navLinks.push(v);
    b.group.add(v);
  }
  redraw();
}

/** Campus graph lines at the current floor spacing; set by drawCampus. */
let restackCampus: (() => void) | null = null;

/** Campus graph: walkways, exit -> walkway edges and bridges/tunnels, in the scene (they span buildings). */
async function drawCampus(c: NavGraph) {
  const all = merge([...(await Promise.all([...built.keys()].map((id) => navGraph(id).catch(() => empty)))), c]);
  const byId = new Map(all.nodes.map((n) => [n.id, n]));
  const ends: [NavNode, NavNode][] = [], col: number[] = [], rgb = new THREE.Color();
  for (const e of c.edges) {
    const a = byId.get(e.from), z = byId.get(e.to);
    if (!a || !z) continue;
    rgb.setHex(navColor[e.kind === "building_link" ? e.kind : a.kind === "exit" || z.kind === "exit" ? "exit" : "outdoor"]);
    ends.push([a, z]);
    col.push(...rgb.toArray(), ...rgb.toArray());
  }
  const pos = () => ends.flatMap(([a, z]) => [a.point[0], nodeY(a) + NAV_Y, a.point[1], z.point[0], nodeY(z) + NAV_Y, z.point[1]]);
  const v = navObject("line", pos(), col);
  restackCampus = () => v.geometry.setAttribute("position", new THREE.Float32BufferAttribute(pos(), 3));
  scene.add(v);
  redraw();
}

// ---------- room search ----------

const pinTag = document.createElement("div");
pinTag.className = "tag pin";
const pin = new CSS2DObject(pinTag);
const qIn = $<HTMLInputElement>("q"), results = $<HTMLUListElement>("r");
const norm = (s: string) => s.toUpperCase().replace(/[\s-]+/g, "");

function roomSearch(input: HTMLInputElement, list: HTMLUListElement, pick: (b: Built, f: BuiltFloor, r: Room) => void) {
  input.oninput = () => {
    const q = norm(input.value);
    const hits: HTMLLIElement[] = [];
    if (q) for (const b of built.values()) for (const f of b.floors) for (const r of f.rooms) {
      if (hits.length >= 30) break;
      if (!norm(b.id + r[0]).includes(q) && !norm(r[0]).startsWith(q)) continue;
      const li = document.createElement("li");
      const btn = li.appendChild(document.createElement("button"));
      btn.textContent = `${b.id} ${r[0]} · floor ${f.level}`;
      btn.onclick = () => {
        pick(b, f, r);
        if (narrow.matches) $<HTMLDetailsElement>("pd").open = false; // fold the panel off the map
      };
      hits.push(li);
    }
    list.replaceChildren(...hits);
  };
}
roomSearch(qIn, results, goToRoom);
roomSearch($("q2"), $("r2"), routeTo);

/** Room tag element -> its room, for the click handler (MapControls takes the pointer, so tags get no clicks of their own). */
const roomOf = new WeakMap<Element, [Built, BuiltFloor, Room]>();
const ROOM_NEAR = 150; // m from the camera: a building framed by select() is about this far

function roomTags(b: Built) {
  for (const f of b.floors) {
    if (f.tags) continue;
    f.tags = new THREE.Group();
    for (const r of f.rooms) {
      const el = document.createElement("div");
      el.className = "tag room";
      el.textContent = r[0];
      roomOf.set(el, [b, f, r]);
      const o = new CSS2DObject(el);
      o.position.set(r[1], 0.6, r[2]); // over the plan overlay (0.12) and nav graph (0.3)
      o.userData.near = ROOM_NEAR;
      f.tags.add(o);
    }
    f.group.add(f.tags);
  }
}

/** Start of the next route: the room last picked in the room search. */
let from: { b: Built; f: BuiltFloor; r: Room } | null = null;

function goToRoom(b: Built, f: BuiltFloor, r: Room) {
  const [label, x, z] = r;
  from = { b, f, r };
  select(b.id, false);
  showFloor(f.id);
  pinTag.textContent = `${b.id} ${label}`;
  pin.position.set(x, 1.5, z);
  f.group.add(pin);
  look(new THREE.Vector3(x, b.group.position.y + f.group.position.y, z), 40, 1200);
}

// ---------- routing ----------

/** NavGraph per building and "campus" (walkways, bridges) from scripts/build_graph.py, fetched once. */
const navs = new Map<string, Promise<NavGraph>>();
const navGraph = (id: string) =>
  navs.get(id) ?? navs.set(id, fetch(`/graph/${id}.json`).then((r) => r.json())).get(id)!;
const empty: NavGraph = { nodes: [], edges: [] };
/** Height of a graph node: its building's ground floor plus its storeys at floor spacing ex; outdoor nodes are on the ground. */
function nodeY(n: NavNode, ex = explode) {
  const b = built.get(n.floorId.split("/")[0]), f = b?.floors.find((f) => f.id === n.floorId);
  return b && f ? b.group.position.y + f.index * STOREY * ex : ground3d.y(n.point[0], n.point[1]);
}
const routePts = (nodes: NavNode[]) => nodes.map((n): [number, number, number] => [n.point[0], nodeY(n) + ROUTE_Y, n.point[1]]);
/** One route finder over every loaded building joined by the campus graph, built on first use. */
let finder: Promise<ReturnType<typeof navigator>> | null = null;
const campusFinder = () =>
  (finder ??= Promise.all([...built.keys(), "campus"].map((id) => navGraph(id).catch(() => (console.warn(id, "no graph"), empty))))
    .then((gs) => navigator(merge(gs))));
const ROUTE_Y = 0.5; // above the nav overlay
const routeMat = new LineMaterial({ color: 0xc2410c, linewidth: 5, depthTest: false }); // width in px; drawn over walls (map view, see setView)
let routeLine: Line2 | null = null;
const routeMsg = $("rs");
/** Drop the route line, its walk and its readout: back to the plain map. */
const clearRoute = () => (routeLine?.removeFromParent(), routeLine?.geometry.dispose(), (routeLine = null), endWalk(), (routeMsg.textContent = ""), redraw());

async function routeTo(b: Built, f: BuiltFloor, to: Room) {
  clearRoute();
  if (!from) return void (routeMsg.textContent = "Pick a start room first.");
  const start = from;
  routeMsg.textContent = "Finding a route…";
  let found;
  try {
    const place = (fl: BuiltFloor, [, x, z, id]: Room) => ({ id, floorId: fl.id, x, z });
    found = (await campusFinder())(place(start.f, start.r), place(f, to));
  } catch (e) {
    console.error(e);
    return void (routeMsg.textContent = "No navigation graph (run scripts/build_graph.py).");
  }
  clearRoute(); // an earlier pick may have finished while this one waited
  const name = `${start.b.id} ${start.r[0]} to ${b.id} ${to[0]}`;
  if (!found) return void (routeMsg.textContent = `No route from ${name}.`);
  routeLine = new Line2(new LineGeometry().setPositions(routePts(found.nodes).flat()), routeMat);
  routeLine.renderOrder = 10;
  scene.add(routeLine);
  startWalk(found.nodes, found.meters);
  const floorIds = [...new Set(found.nodes.map((n) => n.floorId))];
  const where = (n: NavNode) => (built.has(n.floorId.split("/")[0]) ? n.floorId.split("/")[0] : "outside");
  const legs = found.nodes.map(where).filter((v, i, a) => v !== a[i - 1]);
  routeMsg.textContent = `${name}: about ${Math.round(found.meters)} m` +
    (legs.length > 1 ? ` via ${legs.join(" > ")}` : floorIds.length > 1 ? `, ${floorIds.length} floors` : "");
  select(legs.length === 1 ? b.id : null, false);
  if (floorIds.length === 1) showFloor(floorIds[0]);
  const xs = found.nodes.map((n) => n.point[0]), zs = found.nodes.map((n) => n.point[1]);
  const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
  const y = legs.length === 1 ? nodeY(found.nodes[0]) : ground3d.y((x0 + x1) / 2, (z0 + z1) / 2);
  look(new THREE.Vector3((x0 + x1) / 2, y, (z0 + z1) / 2), Math.max(x1 - x0, z1 - z0, 40), 1200);
}

/** Route line and walk track again at the current floor spacing (a scale would also stretch the ground heights). */
function restackRoute() {
  if (!walk || !routeLine) return;
  routeLine.geometry.dispose();
  routeLine.geometry = new LineGeometry().setPositions(routePts(walk.nodes).flat());
  const t = track(walk.nodes.map((n) => [n.point[0], nodeY(n), n.point[1]]));
  walk.s *= t.length / (walk.track.length || 1);
  walk.track = t;
  scrub.max = String(t.length);
}

// ---------- walk-through ----------

const EYE = 1.6; // m: eye height of an average adult (about 1.7 m tall)
const WALK_SPEED = 1.4; // m/s: average walking pace
const SPEEDS = [0.5, 1, 2, 4];
/** Playback speed, a multiple of WALK_SPEED; kept across walks. */
let speed = 1;
const ICON = {
  play: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5v11l9-5.5z"/></svg>`,
  pause: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5h3v11H4zM9 2.5h3v11H9z"/></svg>`,
};
/** Route being played back: its nodes and track, metres walked, the route's heading and the user's look offset (turn, pitch). */
let walk: { nodes: NavNode[]; meters: number; track: Track; s: number; playing: boolean; yaw: number; turn: number; pitch: number } | null = null;
/** Walk view: the camera at eye height on the route instead of the map camera. */
let human = false;
/** Follow view: a chase camera above and behind the walker, looking down into their floor. */
let follow = false;
type View = "map" | "follow" | "walk";
/** Follow camera at zoom 1, m: behind and above the point it looks at, which is ahead of the walker so the next turn shows. */
const FOLLOW = { back: 30, up: 45, ahead: 8 };
/** Follow camera state: the eased walker point and heading, and the wheel's zoom (a multiple of FOLLOW). */
const chaseAt = new THREE.Vector3(), chaseEye = new THREE.Vector3();
let chaseYaw = 0, chaseZoom = 1;
/** Floor follow view last showed (it selects the walker's building and floor), and the pick before it, to give back after. */
let followFloor = "", followBack: { b: string | null; f: string } = { b: null, f: "" };
/** Building the walker is in ("" outside); its exterior is hidden in walk view. */
let walkIn = "";
/** Map camera to return to when leaving walk view. */
let mapCam: { pos: THREE.Vector3; target: THREE.Vector3 } | null = null;

const marker = new THREE.Mesh(new THREE.SphereGeometry(1.2, 16, 12), new THREE.MeshBasicMaterial({ color: 0x1d4ed8, depthTest: false }));
marker.renderOrder = 11; // over the route line
const mini = document.createElement("canvas");
mini.className = "minimap";
mini.hidden = true;
mini.setAttribute("role", "img");
mini.setAttribute("aria-label", "Route minimap, north up");
const bar = document.createElement("div");
bar.className = "walk";
bar.hidden = true;
bar.innerHTML = `
  <div class="walk-row">
    <button id="wp" class="icon"></button>
    <input id="ws" type="range" min="0" step="0.1" value="0" aria-label="Distance along route">
    <button id="wv" title="Walk speed"></button>
    <div class="views" role="group" aria-label="View">
      <button data-v="map" aria-pressed="true">Map</button><button data-v="follow" aria-pressed="false">Follow</button><button data-v="walk" aria-pressed="false">Walk</button>
    </div>
    <button id="wx" class="icon" aria-label="End walk" title="End walk">×</button>
  </div>
  <p class="status" id="wt" aria-live="off"></p>
  <p class="hint" id="wh" hidden></p>`;
app.append(mini, bar);
const wq = <T extends HTMLElement>(id: string) => bar.querySelector<T>("#" + id)!;
const playBtn = wq<HTMLButtonElement>("wp"), scrub = wq<HTMLInputElement>("ws");
const viewBtns = [...bar.querySelectorAll<HTMLButtonElement>(".views button")];
const walkMsg = wq("wt"), walkHint = wq("wh");
playBtn.onclick = () => setPlaying(!walk?.playing);
scrub.oninput = () => walk && ((walk.s = +scrub.value), place());
for (const b of viewBtns) b.onclick = () => setView(b.dataset.v as View);
wq("wx").onclick = clearRoute;
const speedBtn = wq<HTMLButtonElement>("wv");
const showSpeed = () => ((speedBtn.textContent = `${speed}×`), speedBtn.setAttribute("aria-label", `${speed}× speed`));
speedBtn.onclick = () => ((speed = SPEEDS[(SPEEDS.indexOf(speed) + 1) % SPEEDS.length]), showSpeed());
showSpeed();
// Esc: walk or follow view back to the map view, then ends the walk. Registered before the drone's handler, so it still sees `drone` set when Esc lands
addEventListener("keydown", (e) => {
  if (e.code !== "Escape" || !walk || drone || (e.target as HTMLElement).closest?.("input, select, textarea")) return;
  if (human || follow) setView("map");
  else clearRoute();
});

function startWalk(nodes: NavNode[], meters: number) {
  const t = track(nodes.map((n) => [n.point[0], nodeY(n), n.point[1]]));
  walk = { nodes, meters, track: t, s: 0, playing: false, yaw: heading(t, 0) ?? 0, turn: 0, pitch: 0 };
  scrub.max = String(t.length);
  bar.hidden = mini.hidden = false;
  scene.add(marker);
  setPlaying(false);
  place();
}

function endWalk() {
  if (!walk) return;
  setView("map");
  walk = null;
  marker.removeFromParent();
  bar.hidden = mini.hidden = true;
}

function setPlaying(on: boolean) {
  if (!walk) return;
  if (on && walk.s >= walk.track.length) walk.s = 0; // at the end: play again from the start
  walk.playing = on;
  playBtn.innerHTML = on ? ICON.pause : ICON.play;
  playBtn.setAttribute("aria-label", on ? "Pause" : "Play");
}

/** Advance playback by dt seconds; capped so a tab coming back from the background does not jump. */
function play(dt: number) {
  const w = walk!;
  w.s = Math.min(w.track.length, w.s + Math.min(dt, 0.5) * WALK_SPEED * speed);
  if (w.s >= w.track.length) setPlaying(false);
  place();
}

function setView(v: View) {
  const was: View = human ? "walk" : follow ? "follow" : "map";
  if (!walk || v === was) return;
  if (v !== "map") setDrone(false);
  flight = null;
  if (was === "map") mapCam = { pos: camera.position.clone(), target: controls.target.clone() };
  else if (v === "map" && mapCam) {
    camera.position.copy(mapCam.pos);
    controls.target.copy(mapCam.target);
  }
  if (was === "follow") {
    followFloor = "";
    select(followBack.b, false);
    if (followBack.f) showFloor(followBack.f);
  } else if (v === "follow") followBack = { b: current?.id ?? null, f: fSel.value };
  human = v === "walk";
  follow = v === "follow";
  controls.enabled = v === "map";
  walk.turn = walk.pitch = 0;
  camera.near = human ? 0.1 : 1; // 1 m would clip the walls the walker passes
  // room walls (baked 0..WALL_H) rise to the shell's height in walk view, so rooms and corridors close in at eye level
  for (const b of built.values()) b.group.traverse((o) => o.name === "wall" && (o.position.y = o.scale.y = (human ? SHELL_H : WALL_H) / 2));
  routeMat.depthTest = human; // over walls on the map; behind them at eye level
  camera.updateProjectionMatrix();
  for (const b of viewBtns) b.setAttribute("aria-pressed", String(b.dataset.v === v));
  walkHint.hidden = v === "map";
  walkHint.textContent = human ? "Right-drag to look around, scroll to move along the route, Esc for the map."
    : "Right-drag to turn the view, scroll to zoom, Esc for the map.";
  labels.domElement.classList.toggle("looking", human);
  showExteriors();
  place();
  if (follow) chaseCam(Infinity); // start on the walker, not eased in from the map camera
}

/** Ease the follow camera toward the walker by dt seconds; renders only while it still moves. */
function chaseCam(dt: number) {
  const w = walk!, [x, y, z] = w.track.at(w.s).p, k = 1 - Math.exp(-dt * 3); // about a second to settle after a turn
  chaseYaw = turnToward(chaseYaw, w.yaw + w.turn, k);
  chaseAt.lerp(chaseEye.set(x, y, z), k);
  const { eye, at } = chase(chaseAt.toArray(), chaseYaw, FOLLOW.back * chaseZoom, FOLLOW.up * chaseZoom, FOLLOW.ahead * chaseZoom);
  if (camera.position.distanceToSquared(chaseEye.set(...eye)) < 1e-6) return;
  camera.position.copy(chaseEye);
  camera.lookAt(...at);
  zoomTags();
  redraw();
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
    facade.shell.visible = $<HTMLInputElement>("ts").checked;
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
  const dist = (n: NavNode) => at!.distanceTo(new THREE.Vector3(n.point[0], nodeY(n), n.point[1]));
  const door = at && walk?.nodes.filter((n) => n.kind === "door").sort((a, b) => dist(a) - dist(b))[0];
  if (!door) return;
  // only room -> corridor doors have a rot; others face along the route through them
  const k = walk!.nodes.indexOf(door), [p, q] = [walk!.nodes[k - 1] ?? door, walk!.nodes[k + 1] ?? door];
  const c = new THREE.Vector3(door.point[0], nodeY(door), door.point[1]), r = door.rot ?? Math.atan2(q.point[0] - p.point[0], q.point[1] - p.point[1]);
  const ax = new THREE.Vector3(Math.cos(r), 0, -Math.sin(r)), az = new THREE.Vector3(Math.sin(r), 0, Math.cos(r)), up = new THREE.Vector3(0, 1, 0);
  ([[ax, OPEN[0]], [ax.clone().negate(), OPEN[0]], [up, OPEN[1]], [up.clone().negate(), 0.05], [az, OPEN[2]], [az.clone().negate(), OPEN[2]]] as const)
    .forEach(([n, d], i) => doorway[i].setFromNormalAndCoplanarPoint(n, c.clone().addScaledVector(n, d)));
}
// fresh Planes clip x < 0: start with nothing clipped until a walk places the doorway
openDoor(null);

/** Put the marker (map view) or the camera (walk view) at the walked distance; update the readout and minimap. */
function place() {
  if (!walk) return;
  const { p: [x, y, z], i } = walk.track.at(walk.s);
  walk.yaw = heading(walk.track, walk.s) ?? walk.yaw;
  if (human) {
    camera.position.set(x, y + EYE, z);
    camera.rotation.set(walk.pitch, walk.yaw + walk.turn, 0, "YXZ");
  }
  marker.position.set(x, y + 1.2, z);
  marker.visible = !human;
  const n = walk.nodes[i], bid = n.floorId.split("/")[0], b = built.get(bid);
  // follow view looks down into the walker's floor: their building selected (its exterior off) and the floors above cut away
  if (follow && n.floorId !== followFloor) {
    followFloor = n.floorId;
    if ((current?.id ?? "") !== (b ? bid : "")) select(b ? bid : null, false);
    if (b) showFloor(n.floorId);
  }
  facadeOn(human ? b?.floors.find((f) => f.id === n.floorId) : undefined);
  openDoor(human ? camera.position : null);
  if ((b ? bid : "") !== walkIn) {
    walkIn = b ? bid : "";
    if (human) showExteriors();
  }
  scrub.value = String(walk.s);
  const where = b ? `${bid} floor ${b.floors.find((f) => f.id === n.floorId)?.level ?? "?"}` : "Outside";
  // the track also counts storey heights, the route's metres do not: report the route's, so both readouts agree
  walkMsg.textContent = `${where} · ${Math.round((walk.s / (walk.track.length || 1)) * walk.meters)} of ${Math.round(walk.meters)} m`;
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
  c.rotate(-(human ? w.yaw + w.turn : w.yaw)); // camera looks along (-sin yaw, -cos yaw) in x, z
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

// map view: click a tag to pick its building, empty map for the whole campus.
// MapControls captures the pointer, so the click lands on the labels layer, not the tag.
let down: { x: number; y: number } | null = null;
labels.domElement.addEventListener("pointerdown", (e) => (down = { x: e.clientX, y: e.clientY }));
labels.domElement.addEventListener("click", (e) => {
  if (human || follow || drone || !down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 4) return; // a pan or orbit, not a click
  const hit = document.elementFromPoint(e.clientX, e.clientY)?.closest<HTMLElement>(".tag");
  const room = hit && roomOf.get(hit);
  if (room) return goToRoom(...room); // like picking it in the room search
  if (hit?.classList.contains("poi")) return; // stops, lots and stations pick nothing
  const id = hit?.dataset.id ?? null;
  if (id || current) select(id);
});

// walk, follow and drone view: right-drag (touch: any drag) turns the view the way the pointer moves (like a first-person game),
// 2 pi per screen height like the map's right-drag. The wheel scrubs along the route (walk), zooms (follow) or jumps along the view (drone)
let drag: { x: number; y: number } | null = null;
/** Look angles (yaw, pitch) for a pointer move, as MapControls turns them. */
const lookBy = (e: PointerEvent) => [e.clientX - drag!.x, e.clientY - drag!.y].map((d) => (d * 2 * Math.PI) / labels.domElement.clientHeight);
labels.domElement.addEventListener("pointerdown", (e) => {
  if ((!human && !follow && !drone) || (e.pointerType === "mouse" && e.button !== 2)) return;
  drag = { x: e.clientX, y: e.clientY };
  labels.domElement.setPointerCapture(e.pointerId);
});
labels.domElement.addEventListener("pointermove", (e) => {
  if (drone && drag) {
    const [dx, dy] = lookBy(e);
    drone.yaw -= dx;
    drone.pitch = THREE.MathUtils.clamp(drone.pitch - dy, -1.5, 1.5);
    drag = { x: e.clientX, y: e.clientY };
    camera.rotation.set(drone.pitch, drone.yaw, 0, "YXZ");
    return redraw();
  }
  if ((!human && !follow) || !drag || !walk) return;
  const [dx, dy] = lookBy(e);
  walk.turn -= dx;
  walk.pitch = THREE.MathUtils.clamp(walk.pitch - dy, -1.4, 1.4);
  drag = { x: e.clientX, y: e.clientY };
  place();
});
for (const t of ["pointerup", "pointercancel"]) addEventListener(t, () => (drag = null));
// MapControls blocks the right-click menu only while enabled, and it is off in walk, follow and drone view
labels.domElement.addEventListener("contextmenu", (e) => (human || follow || drone) && e.preventDefault());
labels.domElement.addEventListener("wheel", (e) => {
  if ((!human && !follow) || !walk) return;
  e.preventDefault();
  if (follow) return void (chaseZoom = THREE.MathUtils.clamp(chaseZoom * Math.exp(e.deltaY * 0.001), 0.4, 3)); // chaseCam picks it up
  walk.s = THREE.MathUtils.clamp(walk.s + e.deltaY * 0.02, 0, walk.track.length);
  place();
}, { passive: false });

// ---------- drone view ----------

/** Drone view: fly the camera freely with the keyboard; its look angles (YXZ) and the map camera to land back on. */
let drone: { yaw: number; pitch: number; back: { pos: THREE.Vector3; target: THREE.Vector3 } } | null = null;
/** Keys held down (KeyboardEvent.code), read by fly() every frame. */
const held = new Set<string>();
const droneBtn = $<HTMLButtonElement>("dr"), droneHint = $("dh");
droneBtn.onclick = () => setDrone(!drone);

function setDrone(on: boolean) {
  if (on === !!drone) return;
  if (on) setView("map"); // also restores the map camera, so landing goes back to the map, not the walk
  flight = null;
  controls.enabled = !on;
  held.clear();
  if (on) {
    const e = new THREE.Euler().setFromQuaternion(camera.quaternion, "YXZ");
    drone = { yaw: e.y, pitch: e.x, back: { pos: camera.position.clone(), target: controls.target.clone() } };
  } else if (drone) {
    camera.position.copy(drone.back.pos);
    controls.target.copy(drone.back.target);
    drone = null;
  }
  camera.near = on ? 0.1 : 1; // 1 m would clip walls the drone flies past
  camera.updateProjectionMatrix();
  droneBtn.textContent = on ? "Land" : "Drone view";
  droneBtn.setAttribute("aria-pressed", String(on));
  droneHint.hidden = !on;
  labels.domElement.classList.toggle("flying", on);
  zoomTags();
  redraw();
}

function fly(dt: number) {
  const [dx, dy, dz] = droneStep(held, drone!.yaw, drone!.pitch, dt);
  if (!dx && !dy && !dz) return;
  camera.position.x += dx;
  camera.position.y += dy;
  camera.position.z += dz;
  zoomTags();
  redraw();
}

addEventListener("keydown", (e) => {
  if (!drone || (e.target as HTMLElement).closest?.("input, select, textarea")) return;
  if (e.code === "Escape") return setDrone(false);
  held.add(e.code);
  if (e.code === "Space" || e.code.startsWith("Arrow")) e.preventDefault(); // no button press or page scroll
});
addEventListener("keyup", (e) => {
  held.delete(e.code);
  if (drone && e.code === "Space") e.preventDefault(); // buttons fire on Space keyup: the focused "Land" would land
});
// wheel jumps along the view like Roblox Studio: 25 m a notch (deltaY 100), wheel up forward; the key speed stays the same
const ahead = new THREE.Vector3();
labels.domElement.addEventListener("wheel", (e) => {
  if (!drone) return;
  e.preventDefault();
  camera.position.addScaledVector(camera.getWorldDirection(ahead), -e.deltaY * 0.25);
  zoomTags();
  redraw();
}, { passive: false });
addEventListener("blur", () => held.clear()); // keyup is lost while the window is not focused

// ---------- load ----------

/** Exterior models, nearest the campus centre first; a model that fails keeps the building's shell. `map`: loadMap, which also decodes Draco. */
async function loadExteriors(map: Promise<unknown>) {
  const { models }: ModelManifest = await (await fetch("/models.json")).json();
  const dist = (m: BuildingModel) => Math.hypot(...modelPosition(m));
  const jobs = [...models].sort((a, b) => dist(a) - dist(b)).map((m) => async () => {
    try {
      const o = await loadExterior(m);
      o.position.y = baseY(m.code, o.position.x, o.position.z);
      exteriors.set(m.code, o);
      setTextures(o, $<HTMLInputElement>("tt").checked);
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
  ground3d = terrain(heights);
  if (!ground3d.flat) catchOnTerrain();
  const entries = index.buildings.filter((b) => layout.buildings[b.id]);
  // frame the main campus only: placed buildings include far sites (Spy Hill, the observatory)
  const main = entries.filter((b) => layout.buildings[b.id].component === 0);
  const xs = main.map((b) => layout.buildings[b.id].center);
  const span = Math.max(...xs.map((c) => Math.hypot(c[0], c[1])), 200);
  look(new THREE.Vector3(0, 0, 0), span * 1.4);
  fitShadow(span * 1.2);
  Object.assign(fog, { near: span * 2, far: span * 6 });
  redraw();
  const map = loadMap().catch((e) => console.error("osm.bin", e)); // the map is optional: buildings load without it

  let done = 0;
  const dist = (id: string) => Math.hypot(...layout.buildings[id].center);
  const jobs = [...entries].sort((a, b) => dist(a.id) - dist(b.id)).map((b) => async () => {
    try {
      const res = await loadBuilding(b, layout.buildings[b.id]);
      built.set(b.id, res);
      if (dev) navGraph(b.id).then((g) => drawGraph(res, g), () => console.warn(b.id, "no graph"));
      scene.add(res.group);
      bSel.append(new Option(`${b.id} — ${res.name}`, b.id));
    } catch (err) {
      console.error(b.id, err); // one bad file must not stop the campus from loading
    }
    redraw(); // also on failure: its ground patches may be in
    status.textContent = `Loaded ${++done} / ${entries.length} buildings`;
  });
  await pool(jobs, 6); // browsers open 6 connections per host on HTTP/1.1
  finder = null; // a route asked for while loading only knew the buildings in by then
  if (dev) navGraph("campus").then(drawCampus, () => console.warn("no campus graph"));
  const missing = index.buildings.length - entries.length;
  status.textContent = `${built.size} buildings` + (missing ? `, ${missing} missing from layout.json` : "");
  // after the floors (room search needs them); the models are small, so all load
  await Promise.all([pool(rasterJobs, 2), loadProps().catch((e) => console.error("props.json", e)), loadExteriors(map).catch((e) => console.error("models.json", e))]);
}

main().catch((e) => (status.textContent = `Failed to load: ${e}`));
