import assert from "node:assert/strict";
import { test } from "node:test";
import "../dev/nodeImports.ts";

// the effects start late when the page starts on the bare map (start.ts): they must hear of what came before them
test("an effect that starts late hears of the copies on the map and that it is all built", async () => {
  Object.assign(globalThis, { location: { search: "" }, localStorage: { getItem: () => null, setItem() {} } });
  const { built, dressed, onBuilt, onDressed } = await import("./hooks.ts");
  const heard: string[] = [];
  // as the effects do: what the calls use is declared after them
  const hear = (who: string) => {
    onDressed((url, ims) => say(`${url} ${ims.length}`));
    onBuilt(() => say("built"));
    const say = (what: string) => void heard.push(`${who} ${what}`);
  };
  hear("early");
  dressed("/a.glb", []);
  dressed("/a.glb", [null as never]); // a tier swap: the copies on the map now
  built();
  hear("late");
  await null;
  assert.deepEqual(heard, ["early /a.glb 0", "early /a.glb 1", "early built", "late /a.glb 1", "late built"]);
});

test("each weather report is heard, and onClock only of one that changes the scene", async () => {
  const { onClock, onWeather, setWeather } = await import("./hooks.ts");
  const { override } = await import("./weather.ts");
  let reports = 0, changes = 0;
  onWeather(() => void reports++);
  onClock(() => void changes++);
  const w = override("?weather=snow")!;
  setWeather(w);
  const first = reports;
  setWeather({ ...w });
  assert.equal(changes, 1);
  assert.equal(reports, first + 1);
});

test("with Sky and seasons off the map shows a summer noon without weather, which the weather chip still says", async () => {
  const { liveWeather, lookDate, saidWeather, setWeather, snowCover } = await import("./hooks.ts");
  const { isNight, season } = await import("./clock.ts");
  const { override } = await import("./weather.ts");
  const { ui } = await import("../ui/store.ts");
  const { PRESETS } = await import("../quality.ts");
  setWeather(override("?weather=snow")!);
  ui.set({ clock: { time: "night", season: "winter", weather: "auto" }, theme: "dark" });
  assert.deepEqual([isNight(lookDate()), season(lookDate()), snowCover(lookDate()) > 0.5], [true, "winter", true]);
  ui.set({ graphics: { ...PRESETS.high, sky: false } });
  assert.deepEqual([isNight(lookDate()), season(lookDate()), snowCover(lookDate()), liveWeather()], [false, "summer", 0, null]);
  assert.equal(saidWeather()?.falling, "snow");
});

test("a Weather pick changes what the map draws and leaves the snow on the ground, the pill and the routes' weather real", async () => {
  const { liveWeather, routeWeather, saidWeather, setWeather } = await import("./hooks.ts");
  const { override } = await import("./weather.ts");
  const { ui } = await import("../ui/store.ts");
  const { PRESETS } = await import("../quality.ts");
  const real = override("?weather=-5,snow")!;
  setWeather(real);
  const pick = (weather: "auto" | "clear" | "cloudy" | "rain") => (ui.set({ graphics: PRESETS.high, clock: { time: "auto", season: "auto", weather } }), liveWeather()!);
  assert.equal(pick("auto"), real);
  assert.deepEqual([pick("clear").falling, pick("clear").depth], [null, real.depth]);
  assert.equal(pick("cloudy").cloud, 1);
  assert.equal(pick("rain").falling, "rain");
  assert.deepEqual([saidWeather(), routeWeather()], [real, real]);
});
