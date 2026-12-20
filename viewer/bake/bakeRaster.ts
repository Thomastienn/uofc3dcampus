// Offline, after bake.ts: render every raster-only floor (bin header `raster`) to data/floor_png/<px>/<floorId>.png
// with the viewer's own drawFloor in headless Chrome, page white already keyed out by clearOutside,
// so phones skip painting and getImageData at load. Run: node bake/bakeRaster.ts
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { gunzipSync } from "node:zlib";
import { createServer } from "vite";

const DATA = new URL("../../data/", import.meta.url).pathname;
const SIZES = [512, 1024]; // campus/plan/plans.ts RASTER_PX: phone, desktop

const floors = readdirSync(DATA + "bin").flatMap((f) => {
  const buf = gunzipSync(readFileSync(DATA + "bin/" + f));
  const head = JSON.parse(buf.subarray(4, 4 + buf.readUInt32LE(0)).toString());
  return (head.floors ?? []).filter((x: any) => x.raster).map((x: any) => ({ id: x.id as string, region: x.region }));
});

const server = await createServer({ root: new URL("..", import.meta.url).pathname, logLevel: "warn", server: { port: 0 } });
await server.listen();
const origin = server.resolvedUrls!.local[0];

const profile = mkdtempSync(join(tmpdir(), "bake-raster-"));
const chrome = spawn("google-chrome", ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "about:blank"], { stdio: "ignore" });
try {
  const portFile = join(profile, "DevToolsActivePort");
  // up to 60 s: the first start on a CI machine takes over 10
  for (let i = 0; i < 600 && !existsSync(portFile); i++) await new Promise((r) => setTimeout(r, 100));
  const port = readFileSync(portFile, "utf8").split("\n")[0];
  const tab = await (await fetch(`http://127.0.0.1:${port}/json/new?${origin}campus.json`, { method: "PUT" })).json();
  const ws = new WebSocket(tab.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let seq = 0;
  const pending = new Map<number, (v: any) => void>();
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data as string);
    pending.get(m.id)?.(m);
  };
  const evaluate = (expression: string) =>
    new Promise<any>((r) => (pending.set(++seq, r), ws.send(JSON.stringify({ id: seq, method: "Runtime.evaluate", params: { expression, awaitPromise: true, returnByValue: true } }))));

  // the tab opens on about:blank first; drawFloor needs the page on the server's origin for /images
  while ((await evaluate("location.href")).result?.result?.value !== `${origin}campus.json`) await new Promise((r) => setTimeout(r, 100));

  let bytes = 0;
  for (const { id, region } of floors) {
    // CPU canvas (willReadFrequently): GPU canvas readback leaked the page white into HNSC F1/F4
    const r = await evaluate(`(async () => {
      const { drawFloor, clearOutside } = await import("/src/campus/plan/drawFloor.ts");
      const floor = await (await fetch("/floors/${id}.json")).json();
      const out = [];
      for (const px of ${JSON.stringify(SIZES)}) {
        const c = await drawFloor(floor, ${JSON.stringify(region)}, px, true);
        const ctx = c.getContext("2d");
        const img = ctx.getImageData(0, 0, c.width, c.height);
        clearOutside(img.data, c.width, c.height);
        ctx.putImageData(img, 0, 0);
        out.push(c.toDataURL("image/png"));
      }
      return out;
    })()`);
    const urls: string[] | undefined = r.result?.result?.value;
    if (!urls || r.result?.exceptionDetails) throw new Error(`${id}: ${JSON.stringify(r.result?.exceptionDetails ?? r.error)}`);
    SIZES.forEach((px, i) => {
      const png = Buffer.from(urls[i].split(",")[1], "base64");
      const file = `${DATA}floor_png/${px}/${id}.png`; // ids hold a slash: <building>/<floor>
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, png);
      bytes += png.length;
    });
  }
  console.log(floors.length, "raster floors,", (bytes / 2 ** 20).toFixed(1), "MB of PNG in data/floor_png/");
  ws.close();
} finally {
  const exited = new Promise((r) => chrome.once("exit", r));
  chrome.kill();
  await Promise.all([exited, server.close()]);
  // Chrome's child processes can still write here for a moment after it exits: without retries this threw ENOTEMPTY in CI
  rmSync(profile, { recursive: true, force: true, maxRetries: 10, retryDelay: 100 });
}
