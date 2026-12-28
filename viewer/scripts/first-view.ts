// usage: node scripts/first-view.ts   the pictures index.html shows until the map is drawn, first/tall.avif (phones, the 2D map) and first/wide.avif (3D):
// the view the app starts at, a fifth higher than the screen, so the map's shift under a phone's search bar stays on the picture.
// Taken from the app itself at Very low on the real GPU, a few seconds each. Run it again when that view looks different.
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import sharp from "sharp";

const VIEWER = new URL("..", import.meta.url).pathname, HIGHER = 1.2;
const up = Object.fromEntries(execFileSync(`${VIEWER}scripts/dev-up.sh`, { encoding: "utf8" }).trim().split("\n").map((l) => l.split(/=(.*)/s)));
const ab = (...a: string[]) => execFileSync("agent-browser", ["--session", `${up.SESSION}-first`, "--args", "--ignore-gpu-blocklist,--use-angle=vulkan", ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
const raw = mkdtempSync(`${tmpdir()}/first-`);
mkdirSync(`${VIEWER}first`, { recursive: true });
try {
  // width over height of the pictures: index.html takes the tall one up to a screen of 3:5, the wide one up to 12:5
  for (const [name, wide, height] of [["tall", 0.5, 960], ["wide", 2, 900]] as const) {
    ab("set", "viewport", `${1200 * wide}`, "1200", "2");
    // ?dev, for `cf` below, draws more than the map has: the walkways' graph, and every floor, whose edges come through the walls
    ab("network", "route", "**/graph/campus.json", "--abort");
    ab("open", `${up.URL}/?shot&dev&quality=verylow&map=${name === "tall" ? "2D" : "3D"}&phone=0&off=labels`);
    ab("wait", "--fn", "document.documentElement.dataset.ready", "--timeout", "150000");
    // twice the pixels, made smaller below: edges come out smooth
    ab("eval", `(() => {
      const { st, campus } = cf.raw;
      for (const b of campus.buildings()) b.group.visible = false;
      st.labels.domElement.hidden = true; // what is closed for now is tagged with the labels off too
      st.renderer.setPixelRatio(2);
      st.camera.fov = Math.atan(${HIGHER} * Math.tan((st.camera.fov * Math.PI) / 360)) * 360 / Math.PI;
      st.camera.updateProjectionMatrix();
      return st.rendered().then(() => createImageBitmap(st.renderer.domElement)).then((b) => b.width);
    })()`);
    ab("screenshot", `${raw}/${name}.png`);
    const { size } = await sharp(`${raw}/${name}.png`).resize(height * wide, height).avif({ quality: 40, effort: 6 }).toFile(`${VIEWER}first/${name}.avif`);
    console.log(`first/${name}.avif`, size);
  }
} finally {
  ab("close");
}
