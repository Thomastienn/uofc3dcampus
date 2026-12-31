// usage: node scripts/level-pics.ts   the pictures Settings picks from, levels/<name>.avif: one view of the map at each graphics level, and at Very low in the dark.
// Taken from the app itself on the real GPU, a few seconds each. Run it again when a level looks different.
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import sharp from "sharp";

const VIEWER = new URL("..", import.meta.url).pathname;
/** The TFDL over its lawn: walls, paths, grass and trees, near enough that each level tells from the next. */
const VIEW = "-40,60,130,18,80";
const PICTURES = { verylow: "quality=verylow", dark: "quality=verylow&theme=dark", low: "quality=low", medium: "quality=medium", high: "quality=high" };
const up = Object.fromEntries(execFileSync(`${VIEWER}scripts/dev-up.sh`, { encoding: "utf8" }).trim().split("\n").map((l) => l.split(/=(.*)/s)));
const ab = (...a: string[]) => execFileSync("agent-browser", ["--session", `${up.SESSION}-levels`, "--args", "--ignore-gpu-blocklist,--use-angle=vulkan", ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
const raw = mkdtempSync(`${tmpdir()}/levels-`);
mkdirSync(`${VIEWER}levels`, { recursive: true });
try {
  ab("set", "viewport", "1280", "800");
  for (const [name, set] of Object.entries(PICTURES)) {
    ab("open", `${up.URL}/?shot&${set}&map=3D&off=labels&time=13:00&date=07-15&weather=20#cam=${VIEW}`);
    ab("wait", "--fn", "document.documentElement.dataset.ready", "--timeout", "150000");
    ab("screenshot", `${raw}/${name}.png`);
    // three pixels to a CSS pixel in Settings on a phone
    const { size } = await sharp(`${raw}/${name}.png`).resize(528, 330).avif({ quality: 45, effort: 6 }).toFile(`${VIEWER}levels/${name}.avif`);
    console.log(`levels/${name}.avif`, size);
  }
} finally {
  ab("close");
}
