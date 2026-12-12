// Screenshots and timings on the NVIDIA GPU: node shot.mjs <tag> cam[,cam...] [WxH] [samples] [js, or a .js file, to run first]
import puppeteer from "puppeteer-core";
import { spawn } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
const [tag = "t", cams = "quad", wh = "1920x1080", samples = "96", js = ""] = process.argv.slice(2);
const [width, height] = wh.split("x").map(Number);
mkdirSync("shots", { recursive: true });
const srv = spawn("python3", ["-m", "http.server", "8124", "--bind", "127.0.0.1"], { stdio: "ignore" });
const b = await puppeteer.launch({
  executablePath: "/usr/bin/google-chrome", headless: true, protocolTimeout: 300000,
  env: { ...process.env, __NV_PRIME_RENDER_OFFLOAD: "1", __GLX_VENDOR_LIBRARY_NAME: "nvidia" },
  args: ["--use-angle=gl", "--ignore-gpu-blocklist", "--enable-gpu", `--window-size=${width},${height}`, "--no-first-run", ...(process.env.VSYNC ? [] : ["--disable-gpu-vsync", "--disable-frame-rate-limit"])],
});
try {
  const p = await b.newPage();
  await p.setViewport({ width, height });
  const log = new Set();
  p.on("console", (m) => log.size < 40 && log.add(m.text().slice(0, 3000)));
  p.on("pageerror", (e) => log.add(`PAGE ERROR ${e.stack ?? e}`));
  await p.goto(`http://127.0.0.1:8124/index.html?shot&cam=${cams.split(",")[0]}`);
  try {
    await p.waitForFunction("window.city?.result.total > 0", { timeout: 200000, polling: 500 });
    if (js) {
      const { pics = {}, ...said } = (await p.evaluate(js.endsWith(".js") ? readFileSync(js, "utf8") : js)) ?? {};
      for (const [k, v] of Object.entries(pics)) writeFileSync(`shots/${tag}_${k}.png`, Buffer.from(v.split(",")[1], "base64"));
      console.log(JSON.stringify(said));
    }
    const all = {};
    for (const c of cams.split(",")) {
      await p.evaluate((c) => { city.controls.go(c); for (const k in city.result.ms) delete city.result.ms[k]; city.post.still.n = city.result.total = 0; }, c);
      await p.waitForFunction(`city.post.still.n >= ${samples} && city.result.total > 0`, { timeout: 200000, polling: 200 });
      const { r, url } = await p.evaluate(() => ({ r: JSON.parse(JSON.stringify(city.result)), url: city.renderer.domElement.toDataURL("image/png") }));
      writeFileSync(`shots/${tag}_${c}.png`, Buffer.from(url.split(",")[1], "base64"));
      all[c] = r;
    }
    writeFileSync(`shots/${tag}.json`, JSON.stringify(all, null, 1));
    for (const [c, r] of Object.entries(all)) console.log(c, "GPU", r.total.toFixed(1), Object.entries(r.ms).map(([k, v]) => `${k} ${v.toFixed(1)}`).join(" "), "cpu", r.cpu.toFixed(1), "draws", r.calls, "tris M", (r.triangles / 1e6).toFixed(1), JSON.stringify(r.trees), "load s", r.loadTime.toFixed(0), r.gpu);
  } finally {
    writeFileSync(`shots/${tag}.log`, [...log].join("\n---\n"));
    if (log.size) console.log([...log].join("\n").slice(0, 2500));
  }
} finally {
  await b.close();
  srv.kill();
}
