// High against Ultra inside the app: same views, same camera moves, without what only ?dev draws.
// node app_cmp.mjs <app url> [high,ultra] [60]; 60: at the screen's rate, as in use, else as fast as it goes. start the app with viewer/scripts/dev-up.sh first. Writes shots/app_<view>_<level>.png and prints timings.
import puppeteer from "puppeteer-core";
import { execSync } from "node:child_process";
const [app, levels = "high,ultra", limit] = process.argv.slice(2), W = 1920, H = 1080;
const VIEWS = { air: "30,20,420,38,330", quad: "20,10,190,22,20", tower: "60,60,120,12,300", street: "-10,20,60,6,60" };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const gpuMB = () => +execSync("nvidia-smi --query-gpu=memory.used --format=csv,noheader,nounits");
const idleMB = gpuMB();
for (const level of levels.split(",")) {
  const b = await puppeteer.launch({
    executablePath: "/usr/bin/google-chrome", headless: true, protocolTimeout: 300000,
    env: { ...process.env, __NV_PRIME_RENDER_OFFLOAD: "1", __GLX_VENDOR_LIBRARY_NAME: "nvidia" },
    args: ["--use-angle=gl", "--ignore-gpu-blocklist", "--enable-gpu", `--window-size=${W},${H}`, "--no-first-run", ...(limit ? [] : ["--disable-frame-rate-limit", "--disable-gpu-vsync"])],
  });
  const log = new Set();
  try {
    const p = await b.newPage(), t0 = Date.now();
    p.on("console", (m) => ["error", "warn"].includes(m.type()) && log.size < 12 && log.add(m.text().slice(0, 1500)));
    p.on("pageerror", (e) => log.add(`PAGE ERROR ${e.stack ?? e}`));
    await p.setViewport({ width: W, height: H });
    await p.goto(`${app}/?dev&quality=${level}&time=10:00&date=07-01#cam=${VIEWS.air}`);
    await p.waitForFunction("document.documentElement.dataset.ready", { timeout: 280000, polling: 500 });
    console.log(level, `ready in ${((Date.now() - t0) / 1000).toFixed(0)} s, preset shown: ${await p.evaluate("cf.stats().then((s) => `${s.quality}, ${s.gpu}`)")}`);
    await p.evaluate(() => { // ?dev draws the navigation graph and the floors behind every model
      const { scene, campus, exteriors } = cf.raw;
      scene.traverse((o) => o.name === "nav" && (o.visible = false));
      for (const b of campus.buildings()) if (exteriors.visible(b.id)) b.group.visible = false;
    });
    for (const [k, v] of Object.entries(VIEWS)) {
      const said = await p.evaluate(async (cam) => {
        const [x, z, dist, pitch, bearing] = cam.split(",").map(Number), tick = () => new Promise(requestAnimationFrame), ms = [];
        const start = performance.now();
        let last = start;
        for (let t = 0; t < 4; ) { // 4 s: turn 20 degrees and slide 40 m
          t = (last - start) / 1000;
          cf.look(x + t * 10, z, { dist, pitch, bearing: bearing + t * 5 });
          await tick();
          const now = performance.now();
          if (t > 1) ms.push(now - last);
          last = now;
        }
        const hud = [...document.querySelectorAll(".devlog pre")].map((e) => e.textContent).find((t) => t.includes("GPU "));
        cf.look(x, z, { dist, pitch, bearing });
        ms.sort((a, b) => a - b);
        return `${Math.round(1000 / (ms.reduce((a, b) => a + b) / ms.length))} fps, 95% of frames under ${ms[Math.floor(ms.length * 0.95)].toFixed(1)} ms, worst ${ms.at(-1).toFixed(1)}, ${ms.filter((m) => m > 25).length} of ${ms.length} over 25 ms | ${hud?.split("\n").slice(1, 4).join(" | ")}`;
      }, v);
      console.log(level, k, said);
      await sleep(3000);
      await p.screenshot({ path: `shots/app_${k}_${level}.png` });
    }
    console.log(level, `GPU memory ${gpuMB() - idleMB} MB, idle: ${await p.evaluate("new Promise((r) => { const n = cf.raw.st.renderer.info.render.frame; setTimeout(() => r(cf.raw.st.renderer.info.render.frame - n), 2000); })")} draws in 2 s`);
  } finally {
    if (log.size) console.log(level, [...log].join("\n---\n"));
    await b.close();
  }
}
