// Mobile load benchmark: headless Chrome emulating a mid-range phone on 4G.
// Usage: npm run build && npx vite preview --port 4173 & node bench.ts [url]
// Reports time to first campus view, time to fully loaded, bytes over the wire,
// peak JS heap and Chrome RSS (renderer + GPU process, SwiftShader so GPU memory counts as RAM).
import { spawn, execSync } from "node:child_process";
import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const url = process.argv[2] ?? "http://localhost:4173/";
const PORT = 9333;
const NET = { latency: 60, down: 9e6 / 8, up: 1.5e6 / 8 }; // ~"Fast 4G": 9 Mbps, 60 ms RTT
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

function rssMB(): number {
  // sum RSS over Chrome's process tree
  const rows = execSync("ps -eo pid=,ppid=,rss=").toString().trim().split("\n").map((l) => l.trim().split(/\s+/).map(Number));
  const tree = new Set([chrome.pid!]);
  for (let grew = true; grew; ) {
    grew = false;
    for (const [pid, ppid] of rows) if (tree.has(ppid) && !tree.has(pid)) tree.add(pid), (grew = true);
  }
  return rows.filter(([pid]) => tree.has(pid)).reduce((s, r) => s + r[2], 0) / 1024;
}

let bytes = 0;
events.push((m) => m.method === "Network.loadingFinished" && (bytes += m.params.encodedDataLength));
for (const m of ["Network.enable", "Performance.enable", "Runtime.enable", "Page.enable"]) await send(m);
await send("Network.setCacheDisabled", { cacheDisabled: true });
await send("Network.emulateNetworkConditions", { offline: false, latency: NET.latency, downloadThroughput: NET.down, uploadThroughput: NET.up });
await send("Emulation.setCPUThrottlingRate", { rate: CPU });
await send("Emulation.setDeviceMetricsOverride", { width: 412, height: 915, deviceScaleFactor: 2.625, mobile: true });
await send("Emulation.setTouchEmulationEnabled", { enabled: true });

let peakHeap = 0, peakRss = 0;
const sample = async () => {
  const { metrics } = await send("Performance.getMetrics");
  peakHeap = Math.max(peakHeap, metrics.find((x: any) => x.name === "JSHeapUsedSize").value / 2 ** 20);
  peakRss = Math.max(peakRss, rssMB());
};
const status = () => evaluate(`document.querySelector('.status')?.textContent ?? ''`);
async function until(test: (s: string) => boolean, timeoutMs: number) {
  const t0 = performance.now();
  for (let s = ""; performance.now() - t0 < timeoutMs; await sleep(50)) {
    s = await status();
    await sample();
    if (test(s)) return performance.now() - t0;
  }
  return NaN;
}

const t0 = performance.now();
await send("Page.navigate", { url });
// "first view": the app reports its first buildings on screen (main.ts sets "Loaded n / N" or the final count)
const first = await until((s) => /Loaded [1-9]|^\d+ buildings/.test(s), 600_000);
const full = (await until((s) => /^\d+ buildings/.test(s), 600_000)) + first;
await sleep(1000);
await sample();
const loaded = { heap: peakHeap, rss: rssMB() };
// first requests, ms since navigation: where the first-view time goes
const timeline = await evaluate(`performance.getEntriesByType("resource").slice(0, 10).map((e) => e.name.replace(location.origin, "") + " " + Math.round(e.startTime) + "-" + Math.round(e.responseEnd))`);

// open one heavy floor (biggest building, top floor) to measure the overlay cost
const pick = await evaluate(`(() => { const b = document.querySelector('#b'); b.value = 'HSC'; b.dispatchEvent(new Event('change')); return b.value; })()`);
await sleep(200);
await evaluate(`(() => { const f = document.querySelector('#f'); f.value = f.options[1]?.value; f.dispatchEvent(new Event('change')); })()`);
const floorMs = await until((s) => s.includes("floor"), 120_000);
await sleep(500);
await sample();

const r = (n: number) => Math.round(n);
console.log(JSON.stringify({
  firstViewMs: r(first), fullyLoadedMs: r(full), wireMB: +(bytes / 2 ** 20).toFixed(1),
  heapPeakMB: r(peakHeap), rssAfterLoadMB: r(loaded.rss), rssPeakMB: r(peakRss),
  timeline,
  floorOverlay: { building: pick, ms: r(floorMs), status: await status() }, final: await status(),
}, null, 2));
ws.close();
chrome.kill();
process.exit(0);
