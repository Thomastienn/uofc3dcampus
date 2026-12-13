// The same #cam links and mouse moves in the app and here: node orbit_cmp.mjs <app url>. Writes shots/orbit_<n>_{app,city}.png, prints each end view.
import puppeteer from "puppeteer-core";
import { spawn } from "node:child_process";
const app = process.argv[2], W = 1600, H = 900;
const VIEWS = ["0,0,664,52.1,0", "60,-40,260,25,300", "-250,150,420,35,60"];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const srv = spawn("python3", ["-m", "http.server", "8126", "--bind", "127.0.0.1"], { stdio: "ignore" });
const said = {};
async function run(name, base, ready, settle) {
  const b = await puppeteer.launch({
    executablePath: "/usr/bin/google-chrome", headless: true, protocolTimeout: 300000,
    env: { ...process.env, __NV_PRIME_RENDER_OFFLOAD: "1", __GLX_VENDOR_LIBRARY_NAME: "nvidia" },
    args: ["--use-angle=gl", "--ignore-gpu-blocklist", "--enable-gpu", `--window-size=${W},${H}`, "--no-first-run"],
  });
  try {
    const p = await b.newPage();
    p.on("pageerror", (e) => console.log(name, "PAGE ERROR", `${e}`));
    await p.setViewport({ width: W, height: H });
    await p.goto(`${base}#cam=${VIEWS[0]}`);
    await p.waitForFunction(ready, { timeout: 200000, polling: 500 });
    for (const [i, v] of VIEWS.entries()) {
      await p.evaluate((h) => { location.hash = h; }, `cam=${v}`);
      await settle(p);
      await p.screenshot({ path: `shots/orbit_${i}_${name}.png` });
    }
    const out = (said[name] = []);
    const moves = { turn: ["right", 950, 420], pan: ["left", 700, 560] };
    for (const [button, x, y] of Object.values(moves)) {
      await p.mouse.move(800, 450);
      await p.mouse.down({ button });
      await p.mouse.move(x, y, { steps: 8 });
      await p.mouse.up({ button });
      await wait(900);
      out.push(await p.evaluate("location.hash"));
    }
    await p.mouse.wheel({ deltaY: -300 });
    await wait(900);
    out.push(await p.evaluate("location.hash"));
    if (name === "city") {
      await p.keyboard.press("o");
      await wait(300);
      out.push(`free: on ${await p.evaluate("city.controls.orbit.on")} hash "${await p.evaluate("location.hash")}" fov ${await p.evaluate("city.camera.fov")}`);
      const was = await p.evaluate("city.camera.position.toArray()");
      await p.keyboard.press("o");
      await wait(300);
      out.push(`back: ${await p.evaluate("location.hash")} camera moved ${await p.evaluate((a) => Math.hypot(...city.camera.position.toArray().map((v, i) => v - a[i])), was)} m`);
      out.push(`still frames ${await p.evaluate("city.post.still.n")}`);
      await p.keyboard.press("0");
      await wait(300);
      out.push(`key 0: ${await p.evaluate("city.camera.position.toArray().join()")} on ${await p.evaluate("city.controls.orbit.on")}`);
    }
  } finally {
    await b.close();
  }
}
try {
  if (app) await run("app", `${app}/?dev&shot&quality=high&time=10:00&date=07-01`, "document.documentElement.dataset.ready", (p) => p.evaluate("cf.idle()").then(() => wait(1500)));
  await run("city", "http://127.0.0.1:8126/index.html", "window.city?.result.total > 0", (p) => wait(400).then(() => p.waitForFunction("city.post.still.n >= 64", { timeout: 100000 })));
} finally {
  srv.kill();
}
for (const [k, v] of Object.entries(said)) console.log(k, v);
