import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { mock, test } from "node:test";
import "../dev/nodeImports.ts";

test("with site storage blocked, start-up reads nothing saved and settings last for the visit", async () => {
  mock.timers.enable({ apis: ["setInterval"] }); // the loading bar's
  Object.defineProperty(globalThis, "localStorage", { configurable: true, get() { throw new DOMException("denied", "SecurityError"); } });
  await import("./boot.ts");
  assert.equal(localStorage.getItem("quality"), null);
  localStorage.setItem("quality", "low");
  assert.equal(localStorage.getItem("quality"), "low");
});

test("the picture of the main campus stays away where the map opens on something else", () => {
  const page = readFileSync(new URL("../../index.html", import.meta.url), "utf8"), [, script] = /(try \{[^]*?\} catch \{\})/.exec(page)!;
  /** On a phone, whose picture is the tall one of the flat map, or a desktop, whose is the wide one of the 3D map. */
  const plain = (phone: boolean, search: string, hash = "", saved = {}) => {
    const dataset = {};
    new Function("localStorage", "location", "document", "matchMedia", script)(saved, { search, hash }, { documentElement: { dataset } }, () => ({ matches: phone }));
    return "plain" in dataset;
  };
  const flat = { "campusfinder.topDown": "1" }, tilted = { "campusfinder.topDown": "0" };
  for (const phone of [true, false]) {
    for (const [search, hash, saved] of [["?explore"], ["?year=1970"], ["?map=2D"], ["", "#cam=1,2,3"], ["", "", { campus: "Foothills" }], ["", "", phone ? tilted : flat]] as [string, string?, object?][])
      assert(plain(phone, search, hash, saved), JSON.stringify([phone, search, hash, saved]));
    for (const [search, saved] of [["", {}], ["?place=MS 211", {}], ["?quality=low", { campus: "Main campus" }], ["", phone ? flat : tilted]] as [string, object][]) assert(!plain(phone, search, "", saved), `${phone} ${search}`);
  }
});

test("the page's own search field says what the overlay's does, which takes its place", () => {
  const [page, app] = ["../../index.html", "../ui/search/SearchBar.tsx"].map((f) => readFileSync(new URL(f, import.meta.url), "utf8"));
  const [, label, placeholder] = /<input type="search"[^>]* aria-label="([^"]+)" placeholder="([^"]+)"/.exec(page)!;
  assert(app.includes(` label="${label}"`) && app.includes(`placeholder="${placeholder}"`));
});

test("what was asked of the page's own search bar is done in the overlay's", async () => {
  const start = async (n: number, value: string, asked: (form: { field: object; gear: object }) => object) => {
    const field = { value, ariaLabel: "Search", dataset: {} as DOMStringMap }, gear = { ariaLabel: "Settings", textContent: "", dataset: {} };
    const form = { field, gear, isConnected: true, querySelector: (q: string) => (q === "input" ? field : asked(form)), remove: () => void (form.isConnected = false) };
    const card = document.createElement("div");
    document.getElementById = () => ({ querySelector: (q: string) => (q === ".boot-search" ? form : card) }) as never;
    return { boot: (await import(`./boot.ts?${n}`)).boot as typeof import("./boot").boot, field, form };
  };
  const clicked: string[] = [], bar = { querySelectorAll: () => ["Campus", "Settings"].map((ariaLabel) => ({ ariaLabel, click: () => clicked.push(ariaLabel) })) } as never;

  const enter = await start(1, "ict 121", (f) => f.field);
  assert.equal(enter.boot.typed(), "ict 121");
  enter.field.dataset.asked = "ict 121";
  assert(enter.boot.handOver(bar), "Enter on the text as it is");
  assert.equal(enter.boot.typed(), "", "the page's own field is gone");
  assert(!enter.boot.handOver(bar), "once only");

  const typedOn = await start(2, "ict 121", (f) => f.field);
  typedOn.field.dataset.asked = "ict";
  assert(!typedOn.boot.handOver(bar), "typed on since: that Enter is void");

  const gear = await start(3, "", (f) => f.gear);
  assert(!gear.boot.handOver(bar));
  assert.deepEqual(clicked, ["Settings"]);
});
