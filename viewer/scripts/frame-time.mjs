// What a change to the look costs: the time of a High frame at the eye-*-jul views (MONTH=jan: the January ones) of visual-cases.txt, on two builds in turns.
// usage: node viewer/scripts/frame-time.mjs before=<app url> after=<app url> [ROUNDS=5] [GPU=nvidia] [QUALITY=low] [ONLY=eye-road-jul,eye-lawn-jul] [W=1600 H=900]
// On the Intel GPU unless GPU=nvidia, as desktop browsers use it. One sample is the median of 40 frames, the camera turning, each
// waited for until the GPU is done with it; the builds alternate every round. Start each app first (dev-up.sh).
// It takes both browser slots of shot.sh, so nothing else draws meanwhile.
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const puppeteer = createRequire(new URL("../../city/web/package.json", import.meta.url))("puppeteer-core");

const { ROUNDS = 5, GPU = "intel", QUALITY = "high", ONLY, W = 1600, H = 900, FRAME_TIME_LOCKED, MONTH = "jul" } = process.env;
if (!FRAME_TIME_LOCKED) {
  const slot = (n) => `${process.env.XDG_RUNTIME_DIR ?? "/tmp"}/campusfinder-shot.${n}`;
  const { status } = spawnSync("flock", [slot(1), "flock", slot(2), process.execPath, fileURLToPath(import.meta.url), ...process.argv.slice(2)], { stdio: "inherit", env: { ...process.env, FRAME_TIME_LOCKED: "1" } });
  process.exit(status ?? 1);
}
const apps = process.argv.slice(2).map((a) => [a.slice(0, a.indexOf("=")), a.slice(a.indexOf("=") + 1)]);
if (!apps.length || apps.some(([name]) => !name)) throw new Error("give before=<url> after=<url>");
const cases = readFileSync(new URL("visual-cases.txt", import.meta.url), "utf8").split("\n").filter((l) => new RegExp(`^eye-\\S+-${MONTH} `).test(l)).map((l) => l.split(" "))
  .filter(([name]) => !ONLY || ONLY.split(",").includes(name)).map(([name, suffix]) => ({ name, page: suffix.split("#cam=")[0], cam: suffix.split("#cam=")[1] }));

const median = (list) => [...list].sort((a, b) => a - b)[list.length >> 1];
const nv = GPU === "nvidia";
const b = await puppeteer.launch({
  executablePath: "/usr/bin/google-chrome", headless: true, protocolTimeout: 300000,
  env: nv ? { ...process.env, __NV_PRIME_RENDER_OFFLOAD: "1", __GLX_VENDOR_LIBRARY_NAME: "nvidia" } : process.env,
  args: [`--use-angle=${nv ? "gl" : "gl-egl"}`, "--ignore-gpu-blocklist", "--enable-gpu", `--window-size=${W},${H}`, "--no-first-run", "--disable-frame-rate-limit", "--disable-gpu-vsync"],
});
try {
  const pages = [];
  for (const [name, url] of apps) {
    const p = await b.newPage();
    p.on("pageerror", (e) => console.log(name, `PAGE ERROR ${e.message}`));
    await p.setViewport({ width: +W, height: +H });
    await p.goto(`${url}/${cases[0].page.replace("?shot", "?dev&shot").replace("quality=high", `quality=${QUALITY}`)}#cam=${cases[0].cam}`);
    await p.waitForFunction("document.documentElement.dataset.ready", { timeout: 280000, polling: 500 });
    const s = await p.evaluate(async () => {
      const { scene, campus, exteriors } = cf.raw; // ?dev draws the navigation graph and the floors behind every model
      scene.traverse((o) => o.name === "nav" && (o.visible = false));
      for (const f of campus.buildings()) if (exteriors.visible(f.id)) f.group.visible = false, Object.defineProperty(f.group, "visible", { get: () => false, set() {} });
      return cf.stats();
    });
    console.log(name, `${s.quality} on ${s.gpu}`);
    pages.push([name, p]);
  }
  const times = Object.fromEntries(cases.map((c) => [c.name, Object.fromEntries(apps.map(([n]) => [n, []]))])), sizes = structuredClone(times);
  for (let r = 0; r < +ROUNDS; r++)
    for (const [name, p] of r % 2 ? pages.toReversed() : pages) {
      await p.bringToFront();
      for (const c of cases) {
        const got = await p.evaluate(async (cam) => {
          const [x, z, dist, pitch, bearing] = cam.split(",").map(Number), { renderer } = cf.raw.st, gl = renderer.getContext(), px = new Uint8Array(4), ms = [];
          for (let i = 0; i < 50; i++) {
            cf.look(x, z, { dist, pitch, bearing: bearing + i * 0.2 });
            const t = performance.now();
            await cf.raw.st.rendered();
            gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); // waits for the GPU
            if (i >= 10) ms.push(performance.now() - t);
          }
          const { calls, triangles } = await cf.stats();
          return { ms: ms.sort((a, b) => a - b)[ms.length >> 1], calls, triangles };
        }, c.cam);
        times[c.name][name].push(got.ms);
        sizes[c.name][name] = got;
      }
    }
  const names = apps.map(([n]) => n), pad = (s, n) => String(s).padStart(n);
  console.log(`\n${"view".padEnd(18)}${names.map((n) => pad(`${n} ms (min-max)`, 26) + pad("calls", 7) + pad("Mtri", 6)).join("")}${names.length > 1 ? pad("diff ms", 10) : ""}`);
  for (const c of cases) {
    const mids = names.map((n) => median(times[c.name][n]));
    console.log(c.name.padEnd(18) + names.map((n, i) => pad(`${mids[i].toFixed(1)} (${Math.min(...times[c.name][n]).toFixed(1)}-${Math.max(...times[c.name][n]).toFixed(1)})`, 26) + pad(sizes[c.name][n].calls, 7) + pad((sizes[c.name][n].triangles / 1e6).toFixed(2), 6)).join("") + (names.length > 1 ? pad((mids.at(-1) - mids[0]).toFixed(1), 10) : ""));
  }
} finally {
  await b.close();
}
