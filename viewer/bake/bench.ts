// Mobile load benchmark: headless Chrome emulating a mid-range phone on 4G.
// Usage: npm run build && npx vite preview --port 4173 & node bake/bench.ts [url] [--weak] [--warm]
// --weak: weak campus wifi instead of 4G; --warm: a repeat visit (one load first, so the service worker has the files).
// Reports time to first campus view, to the ready flag, how long the page then stays blocked, bytes over the wire (and by file type),
// peak JS heap and Chrome memory (PSS: renderer + GPU process, SwiftShader so GPU memory counts as RAM).
import { spawn, execSync } from "node:child_process";
import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const flags = process.argv.slice(2).filter((a) => a.startsWith("--"));
const url = process.argv.slice(2).find((a) => !a.startsWith("--")) ?? "http://localhost:4173/";
const weak = flags.includes("--weak"), warm = flags.includes("--warm");
const PORT = 9333;
const NET = weak ? { latency: 300, down: 1.5e6 / 8, up: 0.75e6 / 8 } // a far corner of campus wifi: 1.5 Mbps, 300 ms RTT
  : { latency: 60, down: 9e6 / 8, up: 1.5e6 / 8 }; // ~"Fast 4G": 9 Mbps, 60 ms RTT
const CPU = 4; // Lighthouse mobile CPU slowdown

const chrome = spawn("google-chrome", [
  "--headless=new", `--remote-debugging-port=${PORT}`, `--user-data-dir=${mkdtempSync(join(tmpdir(), "bench-"))}`,
  "--no-first-run", "--enable-unsafe-swiftshader", "--use-angle=swiftshader", "about:blank",
], { stdio: "ignore" });
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
let ver;
for (let i = 0; i < 50 && !ver; i++) ver = await fetch(`http://127.0.0.1:${PORT}/json/version`).then((r) => r.json(), () => sleep(100));
const tab = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: "PUT" })).json();
const ws = new WebSocket(tab.webSocketDebuggerUrl);
await new Promise((r) => (ws.onopen = r));
let seq = 0;
const pending = new Map<number, (v: any) => void>();
const events: ((m: any) => void)[] = [];
ws.onmessage = (e) => {
  const m = JSON.parse(e.data as string);
  if (m.id) pending.get(m.id)?.(m.result ?? m);
  else for (const f of events) f(m);
};
const send = (method: string, params = {}) => new Promise<any>((r) => { pending.set(++seq, r); ws.send(JSON.stringify({ id: seq, method, params })); });
const evaluate = async (expr: string) => (await send("Runtime.evaluate", { expression: expr, returnByValue: true })).result?.value;

function memMB(): number {
  // sum memory over Chrome's process tree
  const rows = execSync("ps -eo pid=,ppid=,rss=").toString().trim().split("\n").map((l) => l.trim().split(/\s+/).map(Number));
  const tree = new Set([chrome.pid!]);
  for (let grew = true; grew; ) {
    grew = false;
    for (const [pid, ppid] of rows) if (tree.has(ppid) && !tree.has(pid)) tree.add(pid), (grew = true);
  }
  // PSS, not RSS: Chrome's processes share libraries, and summed RSS counts them once per process
  // (an empty headless Chrome sums to ~4.5 GB RSS)
  const pss = (pid: number) => {
    try {
      return +(readFileSync(`/proc/${pid}/smaps_rollup`, "utf8").match(/^Pss:\s+(\d+)/m)?.[1] ?? 0);
    } catch {
      return 0; // process exited between ps and the read
    }
  };
  return rows.filter(([pid]) => tree.has(pid)).reduce((s, r) => s + pss(r[0]), 0) / 1024;
}

for (const m of ["Network.enable", "Performance.enable", "Runtime.enable", "Page.enable"]) await send(m);
if (!warm) await send("Network.setCacheDisabled", { cacheDisabled: true });
await send("Network.emulateNetworkConditions", { offline: false, latency: NET.latency, downloadThroughput: NET.down, uploadThroughput: NET.up });
await send("Emulation.setCPUThrottlingRate", { rate: CPU });
await send("Emulation.setDeviceMetricsOverride", { width: 412, height: 915, deviceScaleFactor: 2.625, mobile: true });
await send("Emulation.setTouchEmulationEnabled", { enabled: true });

let peakHeap = 0, peakMem = 0;
const sample = async () => {
  const { metrics } = await send("Performance.getMetrics");
  peakHeap = Math.max(peakHeap, metrics.find((x: any) => x.name === "JSHeapUsedSize").value / 2 ** 20);
  peakMem = Math.max(peakMem, memMB());
};
/** Poll until the page expression is true; ms waited. */
async function until(expr: string, timeoutMs: number) {
  const t0 = performance.now();
  for (; performance.now() - t0 < timeoutMs; await sleep(50)) {
    await sample();
    if (await evaluate(expr)) return performance.now() - t0;
  }
  return NaN;
}

// long tasks (>50 ms) block taps and drags: record [start, duration] from the first script on
await send("Page.addScriptToEvaluateOnNewDocument", { source:
  "performance.setResourceTimingBufferSize(5000); window.__long = []; new PerformanceObserver((l) => window.__long.push(...l.getEntries().map((e) => [e.startTime, e.duration]))).observe({ type: 'longtask' });" });

// "first view": the loading screen lifts (boot.ts), which is when the user can first use the campus
const lifted = "location.protocol !== 'about:' && !!document.body && (!document.getElementById('boot') || 'leaving' in document.getElementById('boot').dataset)";
const ready = "location.protocol !== 'about:' && !!document.documentElement.dataset.ready";
if (warm) {
  await send("Page.navigate", { url });
  await until(ready, 600_000);
  // the worker takes over and saves what the page fetched
  await until("!!navigator.serviceWorker.controller", 120_000);
  await sleep(8000);
  await send("Page.navigate", { url: "about:blank" });
  await sleep(500);
  peakHeap = peakMem = 0;
}
const t0 = performance.now();
await send("Page.navigate", { url });
const first = await until(lifted, 600_000);
const readyMs = first + await until(ready, 600_000);
// "fully loaded": nothing fetched for 3 s after that (anything that trails the first view)
let lastNet = performance.now();
events.push((m) => m.method?.startsWith("Network.") && (lastNet = performance.now()));
while (performance.now() - lastNet < 3000 && performance.now() - t0 < 600_000) await sleep(100), await sample();
const full = lastNet - t0;
await sleep(1000);
await sample();
const loaded = { heap: peakHeap, mem: memMB() };
// responsiveness: the app renders every frame, so idle frame time = cost of one whole-campus frame
const frames: number[] = (await send("Runtime.evaluate", { awaitPromise: true, returnByValue: true, expression:
  "new Promise((done) => { const t = []; let last = performance.now(); const end = last + 3000;" +
  " const tick = (now) => { t.push(now - last); last = now; now < end ? requestAnimationFrame(tick) : done(t); }; requestAnimationFrame(tick); })" })).result.value;
frames.sort((a, b) => a - b);
const tasks: [number, number][] = await evaluate("window.__long");
const long = tasks.map((t) => t[1]);
const blockingMs = long.reduce((s, d) => s + d - 50, 0); // Lighthouse "total blocking time"
// what still loads behind the lifted screen must not freeze it: blocked time between the first view and the ready flag
const blockedAfterViewMs = tasks.filter(([at]) => at > first && at < readyMs).reduce((s, [, d]) => s + d - 50, 0);
// bytes by top folder and file type, from the page's own fetches (a service worker's are not the page's)
const sizes: [string, number][] = await evaluate(`performance.getEntriesByType("resource").map((e) => [new URL(e.name).pathname, e.transferSize])`);
let bytes = 0;
const byType: Record<string, number> = {};
for (const [path, n] of sizes) {
  const top = path.split("/")[1] ?? "";
  const k = (top.includes(".") ? "" : top + "/") + "*." + path.split(".").pop();
  byType[k] = (byType[k] ?? 0) + n;
  bytes += n;
}
// first requests, ms since navigation: where the first-view time goes
const timeline = await evaluate(`performance.getEntriesByType("resource").slice(0, 10).map((e) => e.name.replace(location.origin, "") + " " + Math.round(e.startTime) + "-" + Math.round(e.responseEnd))`);

const r = (n: number) => Math.round(n);
const wireByType = Object.fromEntries(Object.entries(byType).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, +(v / 2 ** 20).toFixed(2)]));
console.log(JSON.stringify({
  net: weak ? "weak wifi" : "4G", visit: warm ? "repeat" : "first",
  firstViewMs: r(first), readyMs: r(readyMs), blockedAfterViewMs: r(blockedAfterViewMs), fullyLoadedMs: r(full), wireMB: +(bytes / 2 ** 20).toFixed(1),
  heapPeakMB: r(peakHeap), memAfterLoadMB: r(loaded.mem), memPeakMB: r(peakMem),
  timeline,
  wireByType,
  frameMs: { median: r(frames[frames.length >> 1]), p95: r(frames[Math.floor(frames.length * 0.95)]) },
  longTasks: { count: long.length, longestMs: r(Math.max(0, ...long)), blockingMs: r(blockingMs) },
}, null, 2));
// shortcut: SwiftShader renders on the CPU, so frame times are slower than a phone GPU; budgets are for
// catching regressions between runs, not absolute phone fps. Recheck them on a real phone now and then.
// Set Dec 2026 at ~1.5-2x the measured value on 4G: first view 4.7-7.3 s on a first visit and 3.8-4.3 s on a repeat one (the
// loading screen lifts once the buildings are in; the map and the models follow), ready 12-14 s (8 MB at 9 Mbps is 7 s of
// it), blocked after the view 1.1-1.5 s, mem peak 1226 MB (empty Chrome ~400), frame median 17 ms, longest task 1.0-1.1 s (3.4 s once, on a busy machine).
// --weak is for reading, not for budgets: its first view was 13 s, its ready 54 s.
const over = weak ? [] : Object.entries({
  firstViewMs: [first, 10_000], readyMs: [readyMs, 25_000], blockedAfterViewMs: [blockedAfterViewMs, 3000], memPeakMB: [peakMem, 1500],
  frameMedianMs: [frames[frames.length >> 1], 300], longestTaskMs: [Math.max(0, ...long), 2000], wireMB: [bytes / 2 ** 20, 13],
}).filter(([, [v, max]]) => !(v <= max)).map(([k, [v, max]]) => `${k} ${r(v)} > ${max}`);
if (over.length) console.error("OVER BUDGET:", over.join(", "));
ws.close();
chrome.kill();
process.exit(over.length ? 1 : 0);
