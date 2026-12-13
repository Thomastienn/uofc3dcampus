// One view, three ways: the app, the measured city, and the app's buildings in the city's light.
// node block_cmp.mjs <what> [app url] [samples]; what: comma list of app,city,block (one block of app buildings),lite (half-sharp photos),all (every app building, half-sharp photos). Writes shots/block_<view>_<what>.png and prints timings.
import puppeteer from "puppeteer-core";
import { spawn } from "node:child_process";
const [what = "block", app, samples = "96"] = process.argv.slice(2), W = 1600, H = 900;
const VIEWS = { air: "30,20,420,38,330", quad: "20,10,190,22,20", tower: "60,60,120,12,300", street: "-10,20,60,6,60" };
const srv = spawn("python3", ["-m", "http.server", "8126", "--bind", "127.0.0.1"], { stdio: "ignore" });
const city = (s) => ({ url: `http://127.0.0.1:8126/index.html${s}`, ready: "window.city?.result.total > 0", settle: `city.post.still.n >= ${samples}` });
const KINDS = { city: city(""), block: city("?models"), lite: city("?models&lite"), all: city("?models=3000&lite"), app: { url: `${app}/?dev&shot&quality=high&time=10:00&date=07-01&off=labels`, ready: "document.documentElement.dataset.ready" } };
try {
  for (const name of what.split(",")) {
    const { url, ready, settle } = KINDS[name];
    const b = await puppeteer.launch({
      executablePath: "/usr/bin/google-chrome", headless: true, protocolTimeout: 300000,
      env: { ...process.env, __NV_PRIME_RENDER_OFFLOAD: "1", __GLX_VENDOR_LIBRARY_NAME: "nvidia" },
      args: ["--use-angle=gl", "--ignore-gpu-blocklist", "--enable-gpu", `--window-size=${W},${H}`, "--no-first-run"],
    });
    const log = new Set();
    try {
      const p = await b.newPage();
      p.on("console", (m) => ["error", "warn"].includes(m.type()) && log.size < 12 && log.add(m.text().slice(0, 1500)));
      p.on("pageerror", (e) => log.add(`PAGE ERROR ${e.stack ?? e}`));
      await p.setViewport({ width: W, height: H });
      await p.goto(`${url}#cam=${VIEWS.air}`);
      await p.waitForFunction(ready, { timeout: 240000, polling: 500 });
      for (const [k, v] of Object.entries(VIEWS)) {
        await p.evaluate((h) => { location.hash = h; }, `cam=${v}`);
        await new Promise((r) => setTimeout(r, 500));
        if (settle) await p.waitForFunction(settle, { timeout: 100000, polling: 200 });
        else await p.evaluate("cf.idle()").then(() => new Promise((r) => setTimeout(r, 1500)));
        if (settle) console.log(name, k, await p.evaluate(() => { const r = city.result; return `GPU ${r.total.toFixed(1)} ms, draws ${r.calls}, ${(r.triangles / 1e6).toFixed(1)} M triangles, GPU memory ${r.gpuMB.toFixed(0)} MB, loaded in ${r.loadTime.toFixed(0)} s${city.app ? `, ${city.app.codes.length} models in ${city.app.meshes.length} meshes` : ""}`; }));
        if (settle) await p.evaluate("document.getElementById('hud').hidden = true");
        await p.screenshot({ path: `shots/block_${k}_${name}.png` });
      }
    } finally {
      if (log.size) console.log(name, [...log].join("\n---\n"));
      await b.close();
    }
  }
} finally {
  srv.kill();
}
