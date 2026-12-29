import assert from "node:assert/strict";
import { test } from "node:test";
import { bare, bloom, bsd, dandelions, daylight, fresh, greenUp, grit, harvest, isNight, isoLocal, leafPiles, leavesLie, pinned, readClock, readTheme, sceneDate, season, shownDate, sunAt, winter, withClock } from "./clock.ts";
import { autumn, frozen } from "./nature/kinds.ts";
import { golden } from "./light/palette.ts";

test("Calgary solar noon at the June solstice: due south, ~62 degrees up", () => {
  const s = sunAt(new Date(Date.UTC(2026, 5, 21, 19, 30))); // 13:30 MDT
  assert.ok(Math.abs(s.elevation - 62) < 1.5, `${s.elevation}`);
  assert.ok(s.z > 0 && Math.abs(s.x) < 0.1); // south is +z
  assert.ok(Math.abs(Math.hypot(s.x, s.y, s.z) - 1) < 1e-9);
});

test("December evening is dark, morning sun rises in the east", () => {
  assert.equal(daylight(sunAt(new Date(Date.UTC(2026, 11, 3, 2))).elevation), 0); // 19:00 MST
  const am = sunAt(new Date(Date.UTC(2026, 2, 20, 14))); // 08:00 MDT, equinox
  assert.ok(am.x > 0.5 && am.elevation > 0 && am.elevation < 20, `${am.elevation}`);
});

test("winter and bare trees by season", () => {
  assert.equal(winter(new Date(2026, 0, 20)), 1);
  assert.equal(winter(new Date(2026, 6, 1)), 0);
  assert.equal(bare(new Date(2026, 6, 1)), 0);
  assert.equal(bare(new Date(2026, 10, 15)), 1);
  assert.equal(winter(new Date(2026, 9, 15)), 0); // October: leaves gone, no snow yet
  assert.equal(winter(new Date(2026, 1, 10)), 1);
  assert.equal(winter(new Date(2026, 4, 5)), 0);
});

test("spring melt: over half till Mar 20, thin patches into April, gone by Apr 20", () => {
  const w = (m: number, d: number) => winter(new Date(2026, m - 1, d));
  assert.ok(w(3, 1) > 0.7 && w(3, 20) > 0.5, `${w(3, 1)} ${w(3, 20)}`);
  assert.ok(w(4, 1) > 0.1 && w(4, 1) < 0.3, `${w(4, 1)}`);
  assert.ok(w(4, 10) < 0.1, `${w(4, 10)}`);
  assert.equal(w(4, 20), 0);
  assert.equal(w(11, 22), 1); // fall side untouched
});

test("spring: lawns green Apr 15 to May 15, leaves out May 5 to Jun 1, pale till mid-June, blossom late May", () => {
  const at = (m: number, d: number) => new Date(2026, m - 1, d);
  assert.equal(greenUp(at(4, 10)), 0);
  assert.ok(greenUp(at(4, 30)) > 0.3 && greenUp(at(4, 30)) < 0.7);
  assert.equal(greenUp(at(5, 20)), 1);
  assert.equal(bare(at(5, 4)), 1);
  assert.ok(bare(at(5, 18)) > 0.3 && bare(at(5, 18)) < 0.7);
  assert.equal(bare(at(6, 1)), 0);
  assert.equal(fresh(at(5, 10)), 1);
  assert.ok(fresh(at(6, 1)) > 0.2 && fresh(at(6, 1)) < 0.8);
  assert.equal(fresh(at(6, 20)), 0);
  assert.equal(fresh(at(10, 1)), 0);
  assert.equal(bloom(at(5, 10)), 0);
  assert.equal(bloom(at(5, 25)), 1);
  assert.equal(bloom(at(6, 15)), 0);
  assert.equal(dandelions(at(5, 1)), 0);
  assert.equal(dandelions(at(5, 30)), 1);
  assert.equal(dandelions(at(7, 15)), 0);
  assert.equal(grit(at(4, 5)), 1);
  assert.equal(grit(at(6, 5)), 0);
  assert.equal(grit(at(10, 5)), 0);
});

test("?time= and ?date= pin the clock", () => {
  const d = sceneDate("?time=21:05&date=01-15", new Date(2026, 6, 4, 10));
  assert.deepEqual([d.getMonth(), d.getDate(), d.getHours(), d.getMinutes()], [0, 15, 21, 5]);
  assert.equal(sceneDate("", new Date(2026, 6, 4, 10)).getHours(), 10);
  assert.equal(isoLocal(sceneDate("?date=01-15", new Date(2026, 6, 31, 10))), "2026-01-15T10:00"); // no year: this one
  assert.equal(isoLocal(sceneDate("?date=2027-02-15", new Date(2026, 11, 31, 10))), "2027-02-15T10:00");
});

test("season follows the snow and the leaves", () => {
  const on = (m: number, d: number) => season(new Date(2026, m - 1, d, 12));
  assert.equal(on(1, 20), "winter");
  assert.equal(on(4, 25), "spring");
  assert.equal(on(7, 15), "summer");
  assert.equal(on(10, 10), "fall");
  assert.equal(on(9, 5), "summer");
  assert.equal(on(9, 20), "fall"); // aspens turning
  assert.equal(on(11, 5), "fall"); // bare, no lasting snow yet
  assert.equal(on(11, 15), "winter");
  assert.equal(on(3, 20), "winter"); // March: still snowy on 4 days in 10
  assert.equal(on(3, 28), "spring");
  assert.equal(on(11, 20), "winter");
  assert.equal(on(5, 25), "spring"); // leaves still filling in
  assert.equal(on(6, 5), "summer");
});

test("fall leaves: gold by Oct 1, shedding slowly through October, bare by early November", () => {
  const at = (m: number, d: number) => autumn(bare(new Date(2026, m - 1, d)));
  assert.equal(bare(new Date(2026, 8, 10)), 0);
  assert.ok(at(10, 1).gold > 0.7 && at(10, 1).drop < 0.05, JSON.stringify(at(10, 1)));
  assert.ok(at(10, 18).drop > 0.35 && at(10, 18).drop < 0.65, JSON.stringify(at(10, 18)));
  assert.equal(at(11, 6).drop, 1);
});

test("Auto picks leave the date as it is", () => {
  const d = new Date(2026, 0, 20, 22, 40);
  assert.equal(pinned(d, { time: "auto", season: "auto" }).getTime(), d.getTime());
  assert.equal(d.getHours(), 22); // d untouched by a pick either
  pinned(d, { time: "noon", season: "summer" });
  assert.equal(d.getHours(), 22);
});

test("each season pick shows its signature, in a leap year too", () => {
  for (const y of [2026, 2028]) {
    const at = (season: "spring" | "summer" | "fall" | "winter") => pinned(new Date(y, 5, 1, 12), { time: "auto", season });
    const spring = at("spring"), fall = at("fall"), w = at("winter");
    assert.ok(bsd(spring) && season(spring) === "spring" && bare(spring) === 1, `${spring}`); // umbrellas on the thaw
    assert.equal(season(at("summer")), "summer");
    assert.ok(harvest(fall) && leafPiles(fall) && season(fall) === "fall" && winter(fall) === 0, `${fall}`);
    assert.equal(autumn(bare(fall)).gold, 1);
    assert.ok(autumn(bare(fall)).drop < 0.35); // most leaves still up
    assert.ok(winter(w) === 1 && frozen(winter(w)) === 1);
  }
});

test("time picks follow the sun in every season", () => {
  for (const season of ["spring", "summer", "fall", "winter"] as const) {
    const e = (time: "sunrise" | "noon" | "sunset" | "night") => sunAt(pinned(new Date(2026, 5, 1), { time, season })).elevation;
    const rise = pinned(new Date(2026, 5, 1), { time: "sunrise", season }), set = pinned(new Date(2026, 5, 1), { time: "sunset", season });
    assert.ok(sunAt(rise).x > 0 && sunAt(set).x < 0, season); // east in the morning, west in the evening
    for (const t of ["sunrise", "sunset"] as const) assert.ok(e(t) > 0 && golden(e(t)) > 0.85, `${season} ${t} ${e(t)}`);
    assert.ok(e("noon") > 15, `${season} noon ${e("noon")}`); // winter's is ~16
    assert.ok(daylight(e("night")) === 0, `${season} night ${e("night")}`);
  }
});

test("readClock: saved picks, anything else Auto", () => {
  assert.deepEqual(readClock(() => '{"time":"night","season":"fall"}'), { time: "night", season: "fall" });
  assert.deepEqual(readClock(() => '{"time":true,"seasons":false}'), { time: "auto", season: "auto" }); // the old switches
  assert.deepEqual(readClock(() => "null"), { time: "auto", season: "auto" });
  assert.deepEqual(readClock(() => { throw new Error(); }), { time: "auto", season: "auto" });
});

test("dev clock: picker value round-trips through ?date= and ?time=", () => {
  const search = withClock("?dev&time=08:00", "2027-01-25T21:30");
  const p = new URLSearchParams(search);
  assert.ok(p.has("dev"));
  assert.equal(p.get("date"), "2027-01-25");
  assert.equal(p.get("time"), "21:30");
  assert.equal(isoLocal(sceneDate(search, new Date(2026, 5, 1))), "2027-01-25T21:30");
  assert.equal(withClock(search), "?dev=");
});

test("fallen leaves: gone for good with the first lasting snow, never into December, even on bare ground", () => {
  const oct = new Date(2026, 9, 28, 12), nov = new Date(2026, 10, 25, 12), dec = new Date(2026, 11, 11, 12);
  assert.ok(leavesLie(oct, 0) && leafPiles(oct, 0));
  assert.ok(!leavesLie(dec, 0) && !leavesLie(nov, 0)); // the calendar's lasting snow is past: bare ground keeps none
  const firstSnow = new Date(2026, 9, 20).getTime();
  assert.ok(!leavesLie(oct, 0, firstSnow)); // snowed to stay Oct 20, melted since: still gone
  assert.ok(leavesLie(oct, 0, new Date(2026, 10, 18).getTime()) && !leavesLie(oct, 0.8)); // not yet; under snow now
});

test("a Dark theme turns an Auto time of day to night and a Light one to day, only where it is not already; a picked time stays", () => {
  const auto = { time: "auto", season: "auto" } as const, day = new Date("2026-06-15T19:00:00Z"), night = new Date("2026-06-15T07:30:00Z");
  assert.deepEqual([isNight(day), isNight(night)], [false, true]);
  assert.deepEqual(shownDate(day, auto, "auto"), day);
  assert.deepEqual(shownDate(day, auto, "light"), day);
  assert.deepEqual(shownDate(night, auto, "dark"), night);
  assert.equal(isNight(shownDate(day, auto, "dark")), true);
  assert.equal(isNight(shownDate(night, auto, "light")), false);
  assert.equal(isNight(shownDate(day, { ...auto, time: "noon" }, "dark")), false);
  assert.equal(season(shownDate(day, { ...auto, season: "winter" }, "dark")), "winter");
});

test("readTheme: a saved pick, anything else Auto", () => {
  assert.deepEqual(["dark", "light", null, "toString", "night"].map(readTheme), ["dark", "light", "auto", "auto", "auto"]);
});
