import assert from "node:assert/strict";
import { test } from "node:test";
import { ui, type UIState } from "../../ui/store.ts";

const calls: string[] = [];
let voices = [{ lang: "en-US", localService: false, default: true, name: "online" }];
const doc = Object.assign(new EventTarget(), { hidden: false });
Object.assign(globalThis, {
  document: doc,
  SpeechSynthesisUtterance: class { text: string; voice?: { name: string }; constructor(text: string) { this.text = text; } },
  speechSynthesis: { getVoices: () => voices, cancel: () => calls.push("(silent)"), speak: (u: { text: string; voice: { name: string } }) => calls.push(`${u.voice.name}: ${u.text}`) },
});
const { voice } = await import("./voice.ts");
voice.start();
const heard = () => calls.splice(0);

const route = { busy: false, msg: "", steps: [{ kind: "stair", text: "Take the stairs up 1 floor to floor 02", i: 1, end: 2 }, { kind: "arrive", text: "Arrive at MS 211", i: 3, end: 3 }] } as unknown as NonNullable<UIState["route"]>;
const move = (s: number, more: Partial<NonNullable<UIState["walk"]>> = {}) =>
  ui.set({ walk: { playing: true, s, max: 100, cum: [0, 30, 36, 100], speed: 1, view: "map", here: { b: "MS", level: "01" }, walked: s, meters: 100, live: false, ...more } });

test("with only online voices it says so and stays off", async () => {
  await voice.toggle();
  assert.match(voice.get().note, /No offline/);
  assert.equal(voice.get().on, false);
  assert.deepEqual(heard(), []);
});

test("off it reads nothing; on it reads by the device's voice, a new step over an old one, and silence is at once", async () => {
  voices = [...voices, { lang: "en-CA", localService: true, default: false, name: "device" }];
  ui.set({ route, buildings: [{ id: "MS", name: "Mathematical Sciences" }] });
  move(15);
  assert.deepEqual(heard(), []);
  await voice.toggle();
  assert.deepEqual(voice.get(), { on: true, note: "" });
  assert.deepEqual(heard(), ["(silent)", "device: Ahead, take the stairs up to floor 2"]);
  move(20), move(99.9, { playing: false }), move(100, { playing: false }); // the end as playback.ts reports it
  assert.deepEqual(heard(), ["(silent)", "device: You have arrived at M S 211"]);
  doc.hidden = true, doc.dispatchEvent(new Event("visibilitychange")), (doc.hidden = false);
  assert.deepEqual(heard(), ["(silent)"], "page hidden");
  move(15);
  assert.deepEqual(heard(), ["(silent)", "device: Ahead, take the stairs up to floor 2"], "played again");
  ui.set({ route: null, walk: null });
  assert.deepEqual(heard(), ["(silent)"], "route closed");
  await voice.toggle();
  assert.deepEqual(heard(), ["(silent)"]);
  ui.set({ route }), move(15);
  assert.deepEqual(heard(), []);
});

test("GPS goes on reading with the page hidden, and a route found again under way does not repeat its step", async () => {
  ui.set({ route: null, walk: null });
  await voice.toggle();
  assert.deepEqual(heard(), ["(silent)", "device: Spoken steps on"]);
  ui.set({ route });
  move(15, { playing: false, live: true });
  assert.deepEqual(heard(), [], "its plan shows");
  ui.set({ going: true });
  assert.deepEqual(heard(), ["(silent)", "device: Ahead, take the stairs up to floor 2"]);
  doc.hidden = true, doc.dispatchEvent(new Event("visibilitychange")), (doc.hidden = false);
  ui.set({ route: { ...route, busy: true }, walk: null });
  move(0, { playing: false }); // as route.ts starts the new walk, before its steps and GPS are in
  ui.set({ route: { ...route, steps: [...route.steps!] } });
  move(16, { playing: false, live: true });
  assert.deepEqual(heard(), []);
  ui.set({ going: false });
  assert.deepEqual(heard(), ["(silent)"], "back to its plan");
});

test("a page loaded again is silent until the speaker is pressed, though it was on before, in the preview and with GPS", async () => {
  assert.equal(voice.get().on, true);
  ui.set({ route: null, walk: null });
  const again: typeof import("./voice.ts") = await import(`./voice.ts?${"again"}`);
  await voice.toggle(); // the page before is gone
  heard();
  again.voice.start();
  assert.equal(again.voice.get().on, false);
  ui.set({ route });
  for (const live of [false, true]) for (const s of [0, 15, 35, 60, 99.9]) move(s, { playing: !live, live });
  assert.deepEqual(heard(), []);
  ui.set({ route: null, walk: null });
  ui.set({ route }), move(15);
  await again.voice.toggle();
  assert.deepEqual(heard(), ["(silent)", "device: Ahead, take the stairs up to floor 2"]);
});
