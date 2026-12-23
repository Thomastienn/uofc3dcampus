// Frame times while walking Explore on a fixed route: MS to ES to SB, MSC to MH, out of a door of MS and back in.
// usage: node viewer/scripts/walk-bench.mjs <app url> [<name>=<app url> ...] [RUNS=3] [PROFILE=<out.cpuprofile>, with the slow frames beside it in <out>.slow.json] [SHOTS=<dir>]
// Several urls (two builds): their runs alternate, and a table compares the medians. Start each app first (dev-up.sh, or vite preview).
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
import { loadavg } from "node:os";
const puppeteer = createRequire(new URL("../../city/web/package.json", import.meta.url))("puppeteer-core");

const { RUNS = 3, PROFILE, SHOTS } = process.env;
const apps = process.argv.slice(2).map((a) => (/^[\w-]+=/.test(a) ? [a.slice(0, a.indexOf("=")), a.slice(a.indexOf("=") + 1)] : [a, a]));
if (!apps.length) throw new Error("give an app url");
const PAGE = "/?dev&explore&b=MS&floor=1&quality=low&time=13:00&date=07-15&weather=20";
const W = Math.PI / 2;
/** Each leg: the building to teleport to if not in it, the spot and bearing to stand at, the keys held and for how long. `ends`: the floor it must end on (null outdoors). */
const LEGS = [
  { name: "MS to ES", floor: "MS/F01", x: 100, z: -233.2, bearing: -W, keys: ["KeyW"], ms: 8500, ends: "ES/F01" },
  { name: "ES to SB", floor: "ES/F01", x: 61.3, z: -224, bearing: Math.PI, keys: ["KeyW"], ms: 6500, ends: "SB/F01" },
  { name: "MSC to MH", floor: "MSC/F01", x: -92.3, z: -14, bearing: 1.035, keys: ["KeyW"], ms: 6500, ends: "MH/F01" },
  { name: "MS out", floor: "MS/F01", x: 148.4, z: -235, bearing: 0, keys: ["KeyW"], ms: 3000, ends: null },
  { name: "MS in", keys: ["KeyS"], ms: 3500, ends: "MS/F01" },
];
/** Four views to compare pictures of, still, with SHOTS. */
const VIEWS = [["MS/F01", 90, -233.2, -W], ["ES/F01", 62, -225, Math.PI], ["MSC/F02", -111.5, -29.5, 1.4], ["KNB/F01", -215, -25, W]];

/** In the page: `stand` on a spot, `leg` holding keys, both giving the milliseconds of each frame. */
function tools() {
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), key = (code, down) => dispatchEvent(new KeyboardEvent(down ? "keydown" : "keyup", { code, bubbles: true }));
  const at = () => cf.explore()?.indoor?.floor ?? null;
  async function until(f) { for (let i = 0; i < 400; i++) { if (f()) return; await sleep(50); } throw new Error(`never got there: ${at()}`); }
  async function frames(ms) {
    const out = [], from = performance.now();
    window.slow ??= [];
    for (let last = from; last - from < ms; ) { await new Promise(requestAnimationFrame); const now = performance.now(); out.push(now - last); if (now - last > 30) slow.push([last, now]); last = now; }
    return out;
  }
  window.benchMark = () => { const t = performance.now(); while (performance.now() - t < 5); return t; }; // seen in the profile: ties its clock to the frames
  window.bench = {
    at,
    async stand(floor, x, z, bearing) {
      const code = floor.split("/")[0];
      if (at()?.split("/")[0] !== code) cf.explore().building(code), await until(() => at()?.split("/")[0] === code && !cf.explore().opening);
      cf.explore().near({ floor, stand: { x, z, bearing } });
      await until(() => at() === floor && !cf.explore().opening);
    },
    async leg(keys, ms) {
      keys.forEach((k) => key(k, true));
      const out = await frames(ms);
      keys.forEach((k) => key(k, false));
      const { x, z } = cf.raw.camera.position;
      return { frames: out, at: at(), x: +x.toFixed(1), z: +z.toFixed(1) };
    },
    floors: () => Object.entries(Object.groupBy(performance.getEntriesByType("measure").filter((m) => m.name.startsWith("floor ")), (m) => m.name.slice(6)))
      .map(([id, list]) => ({ id, total: list.reduce((s, m) => s + m.duration, 0), worst: Math.max(...list.map((m) => m.duration)) })),
  };
}

const pct = (sorted, p) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))];
const median = (list) => pct([...list].sort((a, b) => a - b), 0.5);
const stats = (ms) => {
  const s = [...ms].sort((a, b) => a - b), over = (n) => s.filter((m) => m > n).length;
  return { p50: pct(s, 0.5), p95: pct(s, 0.95), p99: pct(s, 0.99), worst: s.at(-1), over33: over(34), over50: over(50), over100: over(100) }; // 34: two frames of a 60 Hz screen are 33.4
};

async function run(name, url, n) {
  const b = await puppeteer.launch({
    executablePath: "/usr/bin/google-chrome", headless: true, protocolTimeout: 200000,
    env: { ...process.env, __NV_PRIME_RENDER_OFFLOAD: "1", __GLX_VENDOR_LIBRARY_NAME: "nvidia" },
    args: ["--use-angle=gl", "--ignore-gpu-blocklist", "--enable-gpu", "--window-size=1280,720", "--no-first-run"],
  });
  try {
    const p = await b.newPage(), t0 = Date.now(), out = { name, legs: {} };
    p.on("pageerror", (e) => console.log(name, "PAGE ERROR", e.stack ?? e));
    p.on("console", (m) => m.type() === "error" && !/Failed to load resource/.test(m.text()) && console.log(name, "console:", m.text().slice(0, 300)));
    await p.setViewport({ width: 1280, height: 720 });
    await p.goto(url + PAGE);
    await p.waitForFunction("document.documentElement.dataset.ready && cf.explore()?.indoor && !cf.explore().opening", { timeout: 180000, polling: 50 });
    out.start = Date.now() - t0;
    await p.evaluate(tools);
    if (SHOTS) {
      for (const [i, v] of VIEWS.entries()) {
        await p.evaluate(async (v) => { await bench.stand(...v); await new Promise((r) => setTimeout(r, 6000)); await cf.idle(); }, v);
        await p.screenshot({ path: `${SHOTS}/${name}_${i}.png` });
        console.log(name, v[0], JSON.stringify(await p.evaluate("cf.stats().then(({calls, triangles, geometries, textures, programs}) => ({calls, triangles, geometries, textures, programs}))")));
      }
      return;
    }
    const cdp = PROFILE && await p.createCDPSession();
    if (cdp) await cdp.send("Profiler.enable"), await cdp.send("Profiler.setSamplingInterval", { interval: 500 }), await cdp.send("Profiler.start");
    const mark = cdp && await p.evaluate("benchMark()");
    for (const { name: leg, floor, x, z, bearing, keys, ms, ends } of LEGS) {
      if (floor) await p.evaluate((...a) => bench.stand(...a), floor, x, z, bearing);
      const r = out.legs[leg] = await p.evaluate((...a) => bench.leg(...a), keys, ms);
      if (r.at !== ends) console.log(name, `${leg} ended on ${r.at} at ${r.x}, ${r.z}, not ${ends}`);
    }
    out.floors = await p.evaluate("bench.floors()");
    if (cdp) writeFileSync(`${PROFILE}.slow.json`, JSON.stringify({ mark, slow: await p.evaluate("slow") })), writeFileSync(PROFILE, JSON.stringify((await cdp.send("Profiler.stop")).profile));
    out.gpu = await p.evaluate("cf.stats().then((s) => s.gpu)");
    const s = stats(Object.values(out.legs).flatMap((l) => l.frames));
    console.log(`${name} run ${n}: ready ${out.start} ms, load ${loadavg()[0].toFixed(0)}, ${out.gpu}, ${Object.entries(s).map(([k, v]) => `${k} ${v.toFixed(0)}`).join(", ")}`);
    return out;
  } finally {
    await b.close();
  }
}

const all = [];
for (let i = 1; i <= (SHOTS || PROFILE ? 1 : RUNS); i++) for (const [name, url] of i % 2 ? apps : [...apps].reverse()) all.push(await run(name, url, i));
const show = (list) => `${median(list).toFixed(0)} (${Math.min(...list).toFixed(0)}-${Math.max(...list).toFixed(0)})`;
if (all[0]) for (const [name] of apps) {
  const runs = all.filter((r) => r.name === name), table = {};
  for (const leg of [...LEGS.map((l) => l.name), "all"]) {
    const each = runs.map((r) => stats(leg === "all" ? Object.values(r.legs).flatMap((l) => l.frames) : r.legs[leg].frames));
    table[leg] = Object.fromEntries(Object.keys(each[0]).map((k) => [k, show(each.map((s) => s[k]))]));
  }
  console.log(`\n${name}: median (lowest-highest) of ${runs.length} runs, ms; ready ${show(runs.map((r) => r.start))}`);
  console.table(table);
  const ids = [...new Set(runs.flatMap((r) => r.floors.map((f) => f.id)))].sort();
  console.log("building a floor, ms in all / longest without a pause:", ids.map((id) => {
    const of = runs.flatMap((r) => r.floors.filter((f) => f.id === id));
    return `${id} ${show(of.map((f) => f.total))} / ${show(of.map((f) => f.worst))}`;
  }).join("; "));
}
