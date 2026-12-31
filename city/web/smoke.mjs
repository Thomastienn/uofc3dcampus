// Does the built app load, find a room and open its card, with no error on the way? Runs in CI and on the live site after a deploy, on software WebGL.
// usage: node smoke.mjs <app url> <screenshot.png>
import puppeteer from "puppeteer-core";
const [app, shot] = process.argv.slice(2);
const b = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", protocolTimeout: 300000, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", `--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE ${new URL(app).hostname}`] });
const errors = [];
try {
  const p = await b.newPage();
  p.setDefaultTimeout(60000);
  p.on("pageerror", (e) => errors.push(String(e.stack ?? e)));
  // only the app's own server answers here: feeds, map extras and analytics fail to load
  p.on("console", (m) => m.type() === "error" && !m.text().startsWith("Failed to load resource") && errors.push(m.text()));
  await p.setViewport({ width: 1280, height: 800 });
  try {
    await p.goto(`${app}/?quality=verylow&time=13:00&date=07-15&weather=20`);
    const ready = await (await p.waitForFunction("document.documentElement.dataset.ready", { timeout: 280000, polling: 500 })).jsonValue();
    if (ready !== "1") throw new Error(`data-ready is "${ready}"`);
    const shows = (text) => p.waitForFunction((t) => document.querySelector(".overlay").innerText.includes(t), { polling: 250 }, text);
    await p.locator("aria/Search rooms, buildings, places, courses, degrees, events and staff").fill("MS 211");
    await shows("MS 211Y");
    // the live site says the room's use and seats where CI, which has no file for them, says its building
    await p.locator(".ui-results button").filter((e) => /^MS 211\s.*(Mathematical Sciences|Classroom.*) · Floor 02/s.test(e.innerText)).click();
    await shows("Building open");
  } finally {
    await p.screenshot({ path: shot });
  }
} finally {
  await b.close();
  for (const e of errors) console.error("page error:", e);
}
if (errors.length) process.exit(1);
console.log("smoke: loaded, searched, opened a room card");
