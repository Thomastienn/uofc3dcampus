// The same states of the app in two presets, to compare by eye. One load per preset; the clock, camera and view change in place.
// node state_cmp.mjs <app url> [high,ultra] [state,...]: writes shots/state_<state>_<level>.jpg. Start the app with viewer/scripts/dev-up.sh first.
import puppeteer from "puppeteer-core";
const AIR = "30,20,420,38,330", STREET = "-10,20,60,6,60";
const ROUTE = "(async () => { const [a] = await actions.search('MS 211'), [b] = await actions.search('AD 110'); actions.route(a, b); })()";
/** clock (the app's URL pins), camera (its #cam), js: run in the page before the picture. */
const STATES = {
  morning: ["time=10:00&date=07-01", AIR], noon: ["time=13:30&date=07-01", AIR], sunset: ["time=21:15&date=07-01", AIR],
  night: ["time=23:30&date=07-01", AIR], winter: ["time=12:00&date=01-13", AIR], winternight: ["time=20:00&date=01-13", AIR],
  fall: ["time=13:00&date=10-01", AIR], bare: ["time=13:00&date=11-05", AIR], spring: ["time=13:00&date=05-15", AIR],
  street: ["time=13:30&date=07-01", STREET], streetwinter: ["time=12:00&date=01-13", STREET], streetnight: ["time=22:45&date=09-20", STREET], streetfall: ["time=13:00&date=10-08", STREET],
  ...Object.fromEntries(["open", "parking", "faculty", "ground"].map((m) => [`mode_${m}`, ["time=13:30&date=07-01", AIR, `store.set({ mapMode: '${m}' })`]])),
  modenight: ["time=23:30&date=07-01", AIR, "store.set({ mapMode: 'faculty' })"],
  flat: ["time=13:30&date=07-01", AIR, "actions.setTopDown(true)"],
  flatmode: ["time=13:30&date=07-01", AIR, "actions.setTopDown(true), store.set({ mapMode: 'faculty' })"],
  route: ["time=13:30&date=07-01", "150,-60,260,45,20", ROUTE], closed: ["time=02:00&date=07-01", "150,-60,260,45,20", ROUTE],
  walk: ["time=13:30&date=07-01", AIR, `${ROUTE}.then(() => new Promise((r) => setTimeout(r, 1500))).then(() => (actions.scrub(40), actions.setView("walk")))`],
  drone: ["time=13:30&date=07-01", AIR, "cf.raw.cam.go('drone')"],
  ...Object.fromEntries(["Foothills campus", "Spy Hill campus", "Downtown campus", "Rothney Observatory"].map((c) => [c.split(" ")[0].toLowerCase(), ["time=13:30&date=07-01", AIR, `actions.setCampus('${c}')`]])),
  bus: ["time=13:30&date=07-01", AIR, "actions.nextBus()"], animal: ["time=13:30&date=07-01", AIR, "actions.nextAnimal()"], plow: ["time=12:00&date=01-13", AIR, "actions.goToPlow()"],
  follow: ["time=13:30&date=07-01", AIR, `${ROUTE}.then(() => new Promise((r) => setTimeout(r, 1500))).then(() => (actions.scrub(170), actions.setView("follow")))`],
  snowing: ["time=12:00&date=01-13&weather=-30,snow", STREET], rain: ["time=12:00&date=07-01&weather=12,rain", AIR],
  ...Object.fromEntries(["ground", "shells", "textures"].map((l) => [`no${l}`, ["time=13:30&date=07-01", AIR, `actions.setLayer('${l}', false), new Promise((r) => setTimeout(r, 4000))`, `actions.setLayer('${l}', true)`]])),
  // in this order: each changes the settings for the rest
  bareland: ["time=13:30&date=07-01", AIR, "actions.setModels({ ...store.get().models, surroundings: false, trees: false, cars: false })"],
  few: ["time=13:30&date=07-01", AIR, "actions.setModels({ ...store.get().models, surroundings: true, trees: true, cars: true }), actions.setGraphics({ ...store.get().graphics, trees: 0.35, cars: 0 })"],
  plain: ["time=23:30&date=01-13", AIR, "actions.setGraphics({ ...store.get().graphics, scenery: false })"],
  tohigh: ["time=13:30&date=07-01", AIR, "actions.setQuality('high')"],
  toultra: ["time=20:00&date=01-13", AIR, "actions.setQuality('ultra')"],
  low: ["time=19:45&date=07-01", "-10,20,160,9,290"],
  open: ["time=13:30&date=07-01", AIR, "cf.go('MS', 2)"], basement: ["time=13:30&date=07-01", AIR, "cf.go('MS', 'B1')"],
};
const [app, levels = "high,ultra", names = Object.keys(STATES).join()] = process.argv.slice(2);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
for (const level of levels.split(",")) {
  const b = await puppeteer.launch({
    executablePath: "/usr/bin/google-chrome", headless: true, protocolTimeout: 300000,
    env: { ...process.env, __NV_PRIME_RENDER_OFFLOAD: "1", __GLX_VENDOR_LIBRARY_NAME: "nvidia" },
    args: ["--use-angle=gl", "--ignore-gpu-blocklist", "--enable-gpu", "--no-first-run"],
  });
  const log = new Set();
  try {
    const p = await b.newPage();
    p.on("console", (m) => ["error", "warn"].includes(m.type()) && log.size < 12 && log.add(m.text().slice(0, 2500)));
    p.on("pageerror", (e) => log.add(`PAGE ERROR ${e.stack ?? e}`));
    await p.setViewport({ width: 1280, height: 720 });
    await p.goto(`${app}/?dev&shot&quality=${level}&time=10:00&date=07-01#cam=${AIR}`);
    await p.waitForFunction("document.documentElement.dataset.ready", { timeout: 280000, polling: 500 });
    await p.evaluate(() => cf.raw.scene.traverse((o) => o.name === "nav" && (o.visible = false)));
    await p.evaluate(async () => { const m = await import("/src/ui/store.ts"); Object.assign(window, { store: m.ui, actions: m.actions }); });
    await sleep(1500);
    await p.waitForFunction("store.get().switching === null", { timeout: 280000, polling: 500 }); // the city is in
    await sleep(1500);
    console.log(level, await p.evaluate("cf.stats().then((s) => `${s.quality}, ${s.gpu}`)"));
    for (const n of names.split(",")) {
      const [clock, cam, js] = STATES[n];
      await p.evaluate(async (clock, cam, level, js) => {
        history.replaceState(null, "", `/?dev&shot&quality=${level}&${clock}#cam=${cam}`);
        const hooks = await import("/src/life/hooks.ts"), { override } = await import("/src/life/weather.ts");
        hooks.setWeather(override(location.search)), hooks.clockChanged();
        const { campus, exteriors } = cf.raw, [x, z, dist, pitch, bearing] = cam.split(",").map(Number);
        cf.raw.cam.go("esc"), cf.raw.cam.go("land"), actions.clearRoute(), actions.selectBuilding(null), actions.setTopDown(false), store.set({ mapMode: "none" }); // the state before
        cf.look(x, z, { dist, pitch, bearing });
        if (js) await eval(js);
        else for (const b of campus.buildings()) if (exteriors.visible(b.id)) b.group.visible = false; // ?dev draws the floors behind every model
        await cf.idle();
      }, clock, cam, level, js ?? "");
      await sleep(1000);
      await p.waitForFunction("store.get().switching === null", { timeout: 120000, polling: 200 });
      await sleep(2000);
      await p.screenshot({ path: `shots/state_${n}_${level}.jpg`, quality: 85 });
      if (STATES[n][3]) await p.evaluate(STATES[n][3]);
    }
  } finally {
    if (log.size) console.log(level, [...log].join("\n---\n"));
    await b.close();
  }
}
