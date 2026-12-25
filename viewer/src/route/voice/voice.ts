// Spoken steps: reads a followed route's steps aloud (due.ts says which and when) with the browser's own speechSynthesis, only by a
// voice on the device, so no word of a route goes to a speech service. Off on every load until the speaker is pressed: nothing is remembered.
import { ui } from "../../ui/store.ts";
import { teller } from "./due.ts";

/** `note`: why it cannot be turned on. */
let state = { on: false, note: "" };
const subs = new Set<() => void>();
const set = (s: typeof state) => {
  state = s;
  for (const f of [...subs]) f();
};

const synth = () => globalThis.speechSynthesis as SpeechSynthesis | undefined;
/** The device's own English voice, its default one first, then a Canadian one. */
const pick = () => synth()?.getVoices().filter((v) => v.localService && /^en\b/i.test(v.lang)).sort((a, b) => Number(b.default) - Number(a.default) || Number(/CA/.test(b.lang)) - Number(/CA/.test(a.lang)))[0];
/** The browser lists its voices late: wait for the list, but not for long. */
const listed = () => new Promise<void>((done) => {
  const s = synth();
  if (!s || s.getVoices().length) return done();
  s.addEventListener("voiceschanged", () => done(), { once: true });
  setTimeout(done, 1500);
});

const hush = () => synth()?.cancel();
/** Off, with the reason, when no voice may read. */
const refuse = () => set({ on: false, note: "No offline English voice on this device" });
/** Reads `text`, over whatever is still being read. */
function say(text: string) {
  const v = pick();
  if (!v) return refuse();
  hush();
  const u = new SpeechSynthesisUtterance(text);
  u.voice = v;
  u.lang = v.lang;
  synth()!.speak(u);
}

const steps = teller();
/** What was last read along with. */
let following: "" | "gps" | "preview" = "";
const stop = () => {
  if (following) hush();
  following = "";
  steps.reset();
};

/** Each change of the app's state: read the step that is due now. True when one was. */
function step(): boolean {
  const { route, walk: w, buildings } = ui.get();
  if (!state.on) return false;
  if (!route) return stop(), false;
  if (!w || route.busy || !route.steps) return false; // found again under way: the same walk goes on
  if (!w.live && !w.playing && w.s === 0) return following === "preview" && stop(), false; // left; a GPS walk found again starts here too
  // paused it is silent, but playing stops just before it reports the end
  if (!w.live && !w.playing && w.s < w.max) return false;
  following = w.live ? "gps" : "preview";
  // by the route's metres: when floors move apart, w.s is for a moment still of the old height
  const s = (w.walked / (w.meters || 1)) * w.max;
  const text = steps.due(route.steps, { s, cum: w.cum, b: w.here.b, live: w.live }, new Map(buildings.map((b) => [b.id, b.name])));
  if (text) say(text);
  return !!text;
}

export const voice = {
  get: () => state,
  subscribe(f: () => void) {
    subs.add(f);
    return () => void subs.delete(f);
  },
  async toggle() {
    if (state.on) {
      hush();
      steps.reset();
      return set({ on: false, note: "" });
    }
    await listed();
    if (!pick()) return refuse();
    set({ on: true, note: "" });
    if (!step()) say("Spoken steps on"); // in the tap: phones let a page speak only once a tap made it
  },
  /** At start-up: reading along from now on, once it is on. */
  start() {
    ui.subscribe(step);
    document.addEventListener("visibilitychange", () => document.hidden && !ui.get().walk?.live && hush());
  },
};
