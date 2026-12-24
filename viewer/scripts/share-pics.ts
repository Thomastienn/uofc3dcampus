// usage: node scripts/share-pics.ts [<CODE>...]   the picture a shared link shows, share/<CODE>.jpg, for every building with floor
// plans, residence and artwork, or only those named; and og.jpg (CAMPUS), for links to nothing in particular.
// Taken from the app itself on the real GPU, about 2 s each. Run it again for a building whose model or name changed.
import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync } from "node:fs";
import { latLonToWorld } from "../src/campus/model.ts";
import { pictured } from "../src/pages/share.ts";

const VIEWER = new URL("..", import.meta.url).pathname;
const read = (f: string) => JSON.parse(readFileSync(`${VIEWER}../data/${f}`, "utf8"));
const layout = read("layout.json").buildings, models = Object.fromEntries(read("models.json").models.map((m: { code: string }) => [m.code, m]));
const up = Object.fromEntries(execFileSync(`${VIEWER}scripts/dev-up.sh`, { encoding: "utf8" }).trim().split("\n").map((l) => l.split(/=(.*)/s)));

const ab = (...a: string[]) => execFileSync("agent-browser", ["--session", `${up.SESSION}-share`, "--args", "--ignore-gpu-blocklist,--use-angle=vulkan", ...a], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
/** Views the usual one does not suit: distance, pitch, bearing. */
const VIEWS: Record<string, [number, number, number]> = {
  CAMPUS: [560, 38, 320], END: [150, 38, 140], HNSC: [170, 32, 140],
  ART_BEAR: [16, 24, 140], ART_CATHEDRAL_EVENING: [13, 14, 230], ART_GEOMATICS: [16, 24, 230], ART_KNA_DINO: [18, 22, 230], ART_L_STRADDLE: [16, 24, 230],
};

function view(code: string): string {
  if (code === "CAMPUS") return `-20,-20,${VIEWS.CAMPUS}`;
  const m = models[code], [x, z] = latLonToWorld(...(m.centroidLatLon as [number, number]));
  const wide = Math.max(...(layout[code]?.size ?? [code.startsWith("ART_") ? 8 : 60]), m.heightM * 2);
  return [x, z, ...(VIEWS[code] ?? [wide * 1.55 + 18, 30, 320])].map((n) => +n.toFixed(1)).join();
}

/** Pixels from the top of the picture to the roof of `code`, over the middle of the view: the camera looks at the building's foot
 *  with a 45 degree lens (src/stage.ts). */
function roof(code: string): number {
  const [, , dist, pitch] = view(code).split(",").map(Number), h = models[code].heightM, a = (pitch * Math.PI) / 180;
  return Math.round(315 * (1 - (h * Math.cos(a)) / ((dist - h * Math.sin(a)) * Math.tan(Math.PI / 8))));
}
/** The map's pin on the thing meant, as DESIGN.md map-tag-pin, its tip on the roof. */
const pin = (code: string) => `position:fixed;z-index:98;left:600px;top:${Math.max(roof(code), 84)}px;transform:translate(-50%,-100%);padding:8px 24px;border-radius:32px;background:#c2410c;color:#fff;font:700 36px/1.2 Figtree,sans-serif;box-shadow:0 4px 16px rgb(0 0 0/.4)`;

const CARD = `position:fixed;z-index:99;left:32px;bottom:32px;max-width:860px;display:flex;align-items:center;gap:24px;padding:20px 32px 20px 24px;border-radius:24px;background:#fff;color:#000;font-family:Figtree,-apple-system,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;box-shadow:0 8px 32px rgb(0 0 0/.35)`;
const all = pictured(read("campus.json").buildings, Object.values(models)), asked = process.argv.slice(2);
const todo = [{ code: "CAMPUS", name: "UofC Map", sub: "Unofficial 3D map of the U of C" }, ...all].filter((p) => !asked.length || asked.includes(p.code));
mkdirSync(VIEWER + "share", { recursive: true });
ab("set", "viewport", "1200", "630");
ab("open", `${up.URL}/?shot&quality=high&off=labels&time=16:00&date=07-15&weather=20#cam=${view(todo[0].code)}`);
try {
  for (const p of todo) {
    // the ready flag drops on a new #cam and returns once that view is drawn (src/camera/link.ts)
    ab("eval", `location.hash = ${JSON.stringify(`#cam=${view(p.code)}`)}`);
    ab("wait", "300");
    ab("wait", "--fn", "document.documentElement.dataset.ready", "--timeout", "150000");
    ab("eval", `(() => {
      const card = document.getElementById("share-card") ?? document.body.appendChild(Object.assign(document.createElement("div"), { id: "share-card" }));
      card.style.cssText = ${JSON.stringify(CARD)};
      const line = (text, css) => Object.assign(document.createElement("div"), { textContent: text, style: css });
      const icon = Object.assign(new Image(), { src: ${JSON.stringify(`data:image/svg+xml;base64,${readFileSync(VIEWER + "icon.svg").toString("base64")}`)}, style: "width:88px;height:88px;flex:none" });
      const words = document.createElement("div");
      words.append(line(${JSON.stringify(p.name)}, "font-size:52px;font-weight:700;line-height:1.1;text-wrap:balance"), line(${JSON.stringify(p.sub)}, "margin-top:6px;font-size:32px;line-height:1.2;color:#474747"));
      card.replaceChildren(icon, words);
      document.getElementById("share-pin")?.remove();
      if (${p.code !== "CAMPUS"}) {
        const pin = Object.assign(document.createElement("div"), { id: "share-pin", textContent: ${JSON.stringify(p.code.startsWith("ART_") || !layout[p.code] ? p.name : p.code)} });
        pin.style.cssText = ${JSON.stringify(p.code === "CAMPUS" ? "" : pin(p.code))};
        pin.append(Object.assign(document.createElement("div"), { style: "position:absolute;left:50%;top:calc(100% - 12px);width:22px;height:22px;transform:translateX(-50%) rotate(45deg);background:#c2410c;z-index:-1" }));
        document.body.append(pin);
      }
      return icon.decode().then(() => 1);
    })()`);
    ab("screenshot", "--screenshot-format", "jpeg", "--screenshot-quality", "80", p.code === "CAMPUS" ? `${VIEWER}og.jpg` : `${VIEWER}share/${p.code}.jpg`);
  }
} finally {
  ab("close");
}
console.log(`share pictures: ${todo.length}`);
