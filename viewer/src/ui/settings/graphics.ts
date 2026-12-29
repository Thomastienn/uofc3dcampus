// The Graphics setting in use (quality.ts says what each stands for): the saved one at startup, each change put on the stage and
// remembered, and auto quality's steps down.
import { AUTO_KEY, autoPilot, frameSampler, GRAPHICS_KEY, graphicsOf, PRESETS, presetOf, QUALITY_KEY, readAuto, readQuality, startLevel, type Graphics, type Level, type Quality } from "../../quality";
import { fakeProgress } from "../fakeProgress";
import { ui } from "../store";
import { recall } from "./labels";

/** Called on each graphics change but Moving scenery or its frame rate alone (campus/exterior.ts swaps model tiers); a returned promise is that
 *  change's loading, and `progress` (0 to 1) fills the UI's bar. */
type OnLevel = (l: Level, progress: (share: number) => void) => unknown;
/** Brings in what g uses and the page does not have yet: a change to g waits for it. */
type Need = (g: Graphics) => Promise<unknown> | void;

/** The stage's side of a change. All made after this: the renderer starts with these settings. */
interface Hooks {
  /** Set the lights and sky of g. Called before its models and city are asked for, resize after. */
  look(g: Graphics): void;
  /** Set the pixel ratio and shadow map size of g, and draw. */
  resize(g: Graphics): void;
  redraw(): void;
  /** Ultra's city (ultra/city.ts), its code fetched on the first of these calls. */
  city: { ready(): boolean; load(progress: (share: number) => void): Promise<unknown>; offered(): Promise<boolean> };
}

export function graphicsSetting(phone: boolean, { look, resize, redraw, city }: Hooks) {
  let quality = readQuality(location.search, recall(QUALITY_KEY));
  const learned = readAuto(recall(AUTO_KEY));
  /** The preset auto is at (the start one for the rest); custom has none, so auto starts from high's if picked later. */
  const first = startLevel(quality, phone, learned);
  let at = first ?? "high";
  let g: Graphics = graphicsOf(quality, first, recall(GRAPHICS_KEY));
  ui.set({ quality, graphics: g });

  const levelChanged: OnLevel[] = [], needs: Need[] = [];
  /** The needs of the settings the page starts at. */
  const starting: ReturnType<Need>[] = [];
  /** Graphics changes still loading: auto quality does not sample until they settle. */
  let switches = 0;
  /** The switch bar of the latest change (ui/fakeProgress.ts). */
  let bar: ReturnType<typeof fakeProgress> | undefined;
  /** Switch to graphics `to`: pixel ratio and shadow map size now, MSAA on the next load. `shown`: the UI shows `switching` (a
   *  setting picked in Settings); auto's own steps load in the background. */
  function setGraphics(to: Graphics, shown = false) {
    const only = (Object.keys(to) as (keyof Graphics)[]).filter((k) => to[k] !== g[k]);
    g = to;
    ui.set({ graphics: g });
    const waits = needs.map((f) => f(g)).filter(Boolean);
    if (only.length === 1 && (only[0] === "motion" || only[0] === "fps")) return void Promise.allSettled(waits).then(redraw);
    switches++;
    bar?.stop();
    const b = (bar = fakeProgress((switching) => shown && ui.set({ switching })));
    // reads g, not `to`: a change made during the wait has its own turn, and the last one must win whichever wait ends last
    const change = () => {
      look(g);
      const loading = Promise.allSettled([g.ultra && loadCity(b.set), ...levelChanged.map((f) => f(g.detail, g.ultra && !city.ready() ? () => {} : b.set))]);
      resize(g);
      return loading;
    };
    void (waits.length ? Promise.allSettled(waits).then(change) : change()).then(() => { // one that fails leaves the change without its effect
      b.stop();
      if (--switches) return;
      sample = frameSampler(); // drop frames timed before the switch
      ui.set({ switching: null });
    });
  }
  /** Ultra's city; when it cannot load here, the map stays as it is without it and says so for a while. */
  const loadCity = (progress: (share: number) => void) => city.load(progress).catch((e) => {
    console.error(e);
    pick({ ...g, ultra: false });
    ui.set({ error: `Ultra graphics did not load. ${e instanceof Error ? e.message : e}` });
    setTimeout(() => ui.set({ error: "" }), 10_000);
  });
  /** One or more Graphics settings changed: the preset they match, else Custom, saved as setQuality. */
  function pick(to: Graphics) {
    save((quality = presetOf(to) ?? "custom"), to);
    setGraphics(to, true);
  }
  /** Frame times are sampled only once the campus has loaded (measure()), while the camera moves, and not while a level switch
   *  or a floor plan loads, so load hitches do not step auto. Where auto settles is kept for next time. */
  let measuring = false;
  let sample = frameSampler();
  const pilot = autoPilot();
  function timed(ms: number) {
    if (!measuring || switches) return;
    const median = sample(ms);
    if (median === null) return;
    const to = quality === "auto" ? pilot(median, at) : null;
    if (to) {
      setGraphics(PRESETS[(at = to)]);
      try {
        localStorage.setItem(AUTO_KEY, to);
      } catch {} // storage blocked: auto just starts over next time
    }
    if (ui.get().dev) ui.note({ gfx: `${presetOf(g) ?? "custom"} · ${median.toFixed(1)} ms` });
  }

  /** Keep the setting for next time, unless ?quality= pins it for this visit. */
  function save(q: Quality, custom?: Graphics) {
    ui.set({ quality: q });
    if (new URLSearchParams(location.search).has("quality")) return;
    try {
      localStorage.setItem(QUALITY_KEY, q);
      if (custom) localStorage.setItem(GRAPHICS_KEY, JSON.stringify(custom));
    } catch {} // storage blocked: the setting works, it is just not remembered
  }

  return {
    /** The Graphics settings in use. */
    get now() {
      return g;
    },
    /** The Graphics preset, or Custom (the last custom settings saved, else those in use): saved, unless ?quality= is in the URL, and applied now. */
    setQuality(q: Quality) {
      const l = startLevel(q, phone), saved = recall(GRAPHICS_KEY), custom = q === "custom" && !saved ? g : undefined;
      save((quality = q), custom);
      if (l) at = l;
      setGraphics(custom ?? graphicsOf(q, l, saved), true);
    },
    pick,
    /** f brings in what a level uses: now for the one the page starts at, then before each change shows. */
    needs: (f: Need) => (needs.push(f), void starting.push(f(g))),
    /** Settles once the page has what the settings it starts at use. */
    started: () => Promise.allSettled(starting),
    onLevel: (f: OnLevel) => void levelChanged.push(f),
    /** A frame took ms, rendered while the camera moved and nothing else held it up: for auto quality. */
    timed,
    /** Loading is done: start sampling frame times for auto quality, fetch Ultra's city if it starts on, and see if Ultra can be offered. */
    measure: () => {
      measuring = true;
      if (g.ultra) setGraphics(g, true);
      if (!phone) void city.offered().then((ultra) => ui.set({ ultra }));
    },
  };
}
