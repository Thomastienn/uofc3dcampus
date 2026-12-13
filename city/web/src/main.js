// The city on its own page: a renderer, its cameras, the readout. The city itself is city.js.
import * as THREE from "three";
import * as load from "./load.js";
import { lacks, makeCity } from "./city.js";
import { makeControls, CAMS } from "./controls.js";
import { readCam } from "./orbit.js";

const q = new URLSearchParams(location.search);
const hud = document.getElementById("hud");
const t0 = performance.now();
const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: "high-performance", reversedDepthBuffer: true, preserveDrawingBuffer: q.has("shot") });
renderer.info.autoReset = false;
renderer.setPixelRatio(q.has("shot") ? 1 : Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
document.body.prepend(renderer.domElement);
const gl = renderer.getContext();
const dbg = gl.getExtension("WEBGL_debug_renderer_info");
const gpu = gl.getParameter(dbg ? dbg.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
const missing = lacks(renderer);
if (missing) {
  hud.textContent = `${missing}\n${gpu}`;
  throw new Error(missing);
}

const camera = new THREE.PerspectiveCamera(40, 1, 0.5, 200000);
camera.up.set(0, 0, 1);
camera._reversedDepth = true; // three sets this on the first render, the first frame needs it before

// ?models=<metres>: the app's own buildings within that distance of the campus middle, in place of the measured ones
const city = await makeCity(renderer, { models: q.has("models") ? +q.get("models") || 170 : 0, lite: q.has("lite"), progress: (share, file) => (hud.textContent = `loading ${file}\n${(share * 100).toFixed(0)}%`) });
const controls = makeControls(camera, renderer.domElement, city.heights);
const linked = readCam(location.hash);
if (!linked && q.has("cam")) controls.go(q.get("cam"));
else controls.orbitAt(linked ?? undefined);
const loadTime = (performance.now() - t0) / 1000;

// ---- GPU time per stage
const tq = gl.getExtension("EXT_disjoint_timer_query_webgl2");
const ms = {}, peak = {}, waiting = [], pool = [];
let open = null;
function mark(name) {
  if (!tq) return;
  if (open) {
    gl.endQuery(tq.TIME_ELAPSED_EXT);
    waiting.push(open);
  }
  open = null;
  if (!name) return;
  open = { name, query: pool.pop() ?? gl.createQuery() };
  gl.beginQuery(tq.TIME_ELAPSED_EXT, open.query);
}
function collect() {
  const bad = tq && gl.getParameter(tq.GPU_DISJOINT_EXT);
  while (waiting.length && gl.getQueryParameter(waiting[0].query, gl.QUERY_RESULT_AVAILABLE)) {
    const w = waiting.shift(), v = gl.getQueryParameter(w.query, gl.QUERY_RESULT) / 1e6;
    if (!bad) ms[w.name] = ms[w.name] === undefined ? v : ms[w.name] * 0.95 + v * 0.05;
    if (!bad) peak[w.name] = Math.max(peak[w.name] ?? 0, v); // a shadow redraw is one frame, the average hides it
    pool.push(w.query);
  }
}

// ---- frame
const timer = new THREE.Timer();
timer.connect(document);
let frame = 0, interval = 0, cpu = 0;
const result = { gpu, loadTime, ms, peak, get still() { return city.samples; } }, size = new THREE.Vector2();

function resize() {
  renderer.setSize(innerWidth, innerHeight);
  renderer.getDrawingBufferSize(size);
  camera.aspect = size.x / size.y;
  controls.lens();
}
addEventListener("resize", resize);
resize();

renderer.setAnimationLoop(() => {
  timer.update();
  const dt = timer.getDelta(), start = performance.now();
  interval = interval * 0.95 + dt * 1000 * 0.05;
  controls.update(dt);
  camera.updateMatrixWorld();
  camera.updateProjectionMatrix();
  city.draw(camera, mark);
  frame++;
  collect();
  cpu = cpu * 0.95 + (performance.now() - start) * 0.05;
  result.calls = renderer.info.render.calls;
  result.triangles = renderer.info.render.triangles;
  renderer.info.reset();
  if (frame % 20 === 0) {
    const sum = Object.values(ms).reduce((a, b) => a + b, 0);
    Object.assign(result, { total: sum, cpu, interval, gpuMB: load.stats.gpu / 1e6, downloadMB: load.stats.bytes / 1e6, trees: city.trees.count(), size: size.toArray(), cam: camera.position.toArray() });
    hud.textContent = `${gpu}\n${size.x}x${size.y}  ${(1000 / interval).toFixed(0)} fps  GPU ${sum.toFixed(1)} ms  CPU ${cpu.toFixed(1)} ms\n${Object.entries(ms).map(([k, v]) => `${k} ${v.toFixed(1)}`).join("  ")}\n${result.calls} draws  ${(result.triangles / 1e6).toFixed(1)} M triangles  samples ${city.samples}\n${Object.keys(CAMS).map((k, n) => `${(n + 1) % 10} ${k}`).join("  ")}\n${controls.orbit.on ? "orbit, as in the app: drag move, right-drag turn, wheel zoom, O free flight" : "free flight: drag look, WASD + QE move, wheel speed, O orbit"}, H hides this`;
  }
});
addEventListener("keydown", (e) => e.code === "KeyH" && (hud.hidden = !hud.hidden));
window.city = { ...city, result, controls, camera, renderer, THREE };
