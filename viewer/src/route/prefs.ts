// Route preferences as the UI shows them: log-scale sliders, presets, the alternatives offered beside a route, walking pace,
// and their saved state (one localStorage key). Pure (no DOM) so it can be tested; nav.ts prices edges from Prefs.
import { OUTSIDE_MIN, PREFS, type Prefs } from "./nav.ts";

/** Slider position 0..1 maps to k = 0%..800% on a log scale (k = 9^v - 1, 200% at the middle), in 20 steps; one step past 1 is Never.
 *  Log because a detour is felt as a ratio: 0 to 50% matters, 750% to 800% does not. Snapped to a step so presets compare equal.
 *  Only outdoor, unproven and roads go below 0, to SLIDER_MIN, as far as Never is up, so 0 is in the middle. nav.ts counts the last step as the one
 *  before it (-1, the mirror of 1: outside counts as 1/9, so up to 9× longer to stay out). */
export const SLIDER_STEP = 0.05, SLIDER_MAX = 1 + SLIDER_STEP, SLIDER_MIN = -SLIDER_MAX;
export const toK = (v: number) => {
  const i = Math.round(v / SLIDER_STEP);
  return i > 1 / SLIDER_STEP ? Infinity : 9 ** (i * SLIDER_STEP) - 1;
};
export const toSlider = (k: number) =>
  k === Infinity ? SLIDER_MAX : Math.max(SLIDER_MIN, Math.min(1, Math.round(Math.log1p(k) / Math.log(9) / SLIDER_STEP) * SLIDER_STEP));
const HARD = toK(1); // 800%: avoid hard but still find a route

/** Today's best route: never cuts through a room (lecture halls, labs) unless only that reaches it, nothing else avoided. */
export const BEST: Prefs = { outdoor: 0, stairs: 0, rooms: Infinity, climb: 0, elevators: 0, inout: 0, unproven: 0, crossings: 0, roads: 0, rough: 0 };
/** Fastest is Best's Prefs with outdoor set by time alone (route.ts), not the weather's lean. */
export const PRESETS: { id: string; label: string; prefs: Prefs }[] = [
  { id: "best", label: "Best", prefs: BEST },
  { id: "fast", label: "Fastest", prefs: BEST },
  { id: "warm", label: "Indoors", prefs: { ...BEST, outdoor: toK(0.75) } },
  { id: "easy", label: "Fewer stairs", prefs: { ...BEST, stairs: toK(0.75) } },
  { id: "stepfree", label: "Accessible", prefs: { ...BEST, stairs: Infinity } },
  { id: "outside", label: "Outdoors", prefs: { ...BEST, outdoor: toK(-0.5) } },
  { id: "nolift", label: "No elevators", prefs: { ...BEST, elevators: Infinity } },
  { id: "wheels", label: "Stroller or cart", prefs: { ...BEST, stairs: HARD, rough: toK(0.5) } },
  { id: "public", label: "Public ways", prefs: { ...BEST, unproven: HARD } },
];
export const samePrefs = (a: Prefs, b: Prefs) => PREFS.every((k) => a[k] === b[k]);
/** Who sets the outdoor pref: the weather (the calendar without it), Fastest (time alone: icy paths walk slower), or the user's slider. */
export type OutdoorMode = "weather" | "fastest" | "hand";
/** The preset these Prefs are, or "custom". Outdoor is compared only when set by hand (Indoors and Outdoors are all outdoor); Fastest is its mode. */
export const presetOf = (p: Prefs, mode: OutdoorMode = "hand") =>
  PRESETS.find((x) => (x.id === "fast") === (mode === "fastest") && (mode === "hand" || !x.prefs.outdoor)
    && samePrefs(x.prefs, mode === "hand" ? p : { ...p, outdoor: 0 }))?.id ?? "custom";
/** Preset id's Prefs and the outdoor mode it leaves. Best gives outdoor back to the weather, Fastest to time, Indoors and Outdoors set it by
 *  hand; the rest keep the mode (from Fastest: the weather's). Outdoor not set by hand is p's until route.ts sets it. */
export function presetPrefs(id: string, p: Prefs, mode: OutdoorMode): { prefs: Prefs; mode: OutdoorMode } {
  const x = PRESETS.find((q) => q.id === id)!.prefs;
  const m = id === "fast" ? "fastest" : x.outdoor || (mode === "hand" && id !== "best") ? "hand" : "weather";
  return { prefs: m === "hand" ? x : { ...x, outdoor: p.outdoor }, mode: m };
}

export const times = (x: number) => `${+x.toFixed(1)}×`;
/** Outdoor slider in words: which way it leans and how far it goes for it. */
export const insideSay = (k: number) =>
  k === Infinity ? "Never outside"
    : Math.abs(k) < 0.05 ? "No preference"
    : k > 0 ? `Inside, up to ${times(1 + k)} longer`
    : `Outside, up to ${times(1 / Math.max(1 + k, OUTSIDE_MIN))} longer`;
/** Rooms slider in words (Never still cuts through a room when it is the only way in). */
export const roomsSay = (k: number) =>
  k === Infinity ? "Only if no other way"
    : k < 0.05 ? "When shorter"
    : `Corridors, up to ${times(1 + k)} longer`;
/** Stairs slider in words: what a floor of them is worth in walking (nav.ts prices a 4 m storey at 21 m: 18 s up, 14 s down). */
export const stairsSay = (k: number) =>
  k === Infinity ? "No stairs"
    : k < 0.05 ? "Whichever is quicker"
    : `Stairs to save ${Math.round(21 * (1 + k))} m a floor`;

/** Extra ways shown beside a route: the same Prefs avoiding one more thing hard (not Never, so there is always a route). */
export const ALTERNATIVES: { id: "warm" | "easy"; label: string; key: keyof Prefs }[] = [
  { id: "warm", label: "Warmer", key: "outdoor" },
  { id: "easy", label: "Fewer stairs", key: "stairs" },
];
/** The Prefs of an alternative, or null when these already avoid it that hard. */
export const harder = (p: Prefs, key: keyof Prefs): Prefs | null => (p[key] >= HARD ? null : { ...p, [key]: HARD });

/** Walking pace in metres a minute, for the minutes shown; `s`: seconds on stairs and elevators, the same at any pace. */
export const PACES = { slow: 60, normal: 80, fast: 100 } as const;
export type Pace = keyof typeof PACES;
export const minutes = (m: number, pace: Pace, s = 0) => Math.max(1, Math.round(m / PACES[pace] + s / 60));

/** Prefs before any are saved: Indoors in winter, else Best. */
export const defaultPrefs = (winter: boolean) => (winter ? PRESETS.find((p) => p.id === "warm")!.prefs : BEST);

/** How far the weather leans a route inside, as an outdoor slider position 0..1 (never below Best). Cold follows ECCC's wind chill
 *  risk bands (canada.ca wind chill index): low to -9, moderate to -27, high to -39 (skin freezes in 10-30 min), very high to -47,
 *  severe from -48. Heat: a guess, no source read; Calgary is dry, so the air stands for how it feels. Falling rain or snow adds 0.15. */
const COLD: [number, number][] = [[0, 0], [-10, 0.25], [-28, 0.5], [-40, 0.75], [-48, 1]];
const HOT: [number, number][] = [[27, 0], [30, 0.25], [35, 0.5]];
/** pts' y at x, straight between points, flat past the ends. */
function lerp(pts: [number, number][], x: number) {
  if ((x - pts[0][0]) * (pts[1][0] - pts[0][0]) <= 0) return pts[0][1];
  for (let i = 1; i < pts.length; i++) {
    const [a, u] = pts[i - 1], [b, v] = pts[i];
    if ((x - b) * (b - a) <= 0) return u + ((v - u) * (x - a)) / (b - a);
  }
  return pts.at(-1)![1];
}
export const weatherLean = (w: { feels: number; falling: unknown }) => Math.min(1, lerp(COLD, w.feels) + lerp(HOT, w.feels) + (w.falling ? 0.15 : 0));
/** Outdoor steps and climbs (outdoor, not step-free) cost this many times more while paths are icy (weather.ts): like Fewer stairs. */
export const ICY = 1 + toK(0.5);
export const icy = (w: { icy: boolean } | null) => (w?.icy ? ICY : 1);
/** Fastest's outdoor pref while paths are icy: walking on packed snow and ice about 20% slower. A guess, no source read. */
export const SLIP = 0.2;
export const fastestOutdoor = (w: { icy: boolean } | null) => (w?.icy ? SLIP : 0);
/** Route options' line on what the weather did: "Feels like -31°: stays inside up to 3×" (outdoor by the weather) and icy
 *  steps (not on Fastest, which says how much slower it walks on ice); "" when nothing. */
export function weatherSay(w: { feels: number; falling: unknown; icy: boolean }, mode: OutdoorMode = "weather") {
  if (mode === "fastest") return w.icy ? `Icy paths: walking outside counted ${times(1 + SLIP)} slower` : "";
  const k = mode === "weather" ? toK(weatherLean(w)) : 0;
  return [k > 0 && `Feels like ${Math.round(w.feels)}°${w.falling ? `, ${w.falling} falling` : ""}: stays inside up to ${times(1 + k)} longer`,
    w.icy && "Avoids icy outdoor steps"].filter(Boolean).join(" · ");
}

export const ROUTE_KEY = "campusfinder.route";
/** The outdoor mode saved JSON holds: an outdoor pick is "hand" (the weather leaves it be), `fastest: true` Fastest, else the weather. */
export function savedMode(json: string | null): OutdoorMode {
  try {
    const o = JSON.parse(json ?? "{}"), p = o?.prefs;
    return p && typeof p === "object" && "outdoor" in p ? "hand" : o?.fastest === true ? "fastest" : "weather";
  } catch {
    return "weather";
  }
}
/** Saved Prefs and pace from read() (JSON, so Never is saved as null); anything missing or bad is def's, and negative too
 *  (outdoor, unproven and roads alone may go down to SLIDER_MIN). */
export function readRoute(read: () => string | null, def: Prefs = BEST): { prefs: Prefs; pace: Pace } {
  let v: unknown;
  try {
    v = JSON.parse(read() ?? "{}");
  } catch {
    v = {};
  }
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const p = (o.prefs && typeof o.prefs === "object" ? o.prefs : {}) as Record<string, unknown>;
  const lo = (key: keyof Prefs) => (key === "outdoor" || key === "unproven" || key === "roads" ? toK(SLIDER_MIN) : 0);
  const k = (key: keyof Prefs) => (p[key] === null ? Infinity : typeof p[key] === "number" && p[key] >= lo(key) ? toK(toSlider(p[key])) : def[key]);
  const pace = typeof o.pace === "string" && Object.hasOwn(PACES, o.pace) ? (o.pace as Pace) : "normal";
  const prefs = Object.fromEntries(PREFS.map((key) => [key, k(key)])) as unknown as Prefs;
  return { prefs: prefs.stairs ? { ...prefs, elevators: 0 } : prefs, pace }; // one slider sets both (tune/knobs.ts), so none stays set unseen
}
