// Route preferences as the UI shows them: log-scale sliders, presets, the alternatives offered beside a route, walking pace,
// and their saved state (one localStorage key). Pure (no DOM) so it can be tested; nav.ts prices edges from Prefs.
import { OUTSIDE_MIN, type Prefs } from "./nav.ts";

/** Slider position 0..1 maps to k = 0%..800% on a log scale (k = 9^v - 1, 200% at the middle), in 20 steps; one step past 1 is Never.
 *  Log because a detour is felt as a ratio: 0 to 50% matters, 750% to 800% does not. Snapped to a step so presets compare equal.
 *  Only the outdoor slider goes below 0, to SLIDER_MIN (-1, the mirror of 1: outside counts as 1/9, so up to 9× longer to stay out). */
export const SLIDER_STEP = 0.05, SLIDER_MAX = 1 + SLIDER_STEP, SLIDER_MIN = -1;
export const toK = (v: number) => {
  const i = Math.round(v / SLIDER_STEP);
  return i > 1 / SLIDER_STEP ? Infinity : 9 ** (i * SLIDER_STEP) - 1;
};
export const toSlider = (k: number) =>
  k === Infinity ? SLIDER_MAX : Math.max(SLIDER_MIN, Math.min(1, Math.round(Math.log1p(k) / Math.log(9) / SLIDER_STEP) * SLIDER_STEP));
const HARD = toK(1); // 800%: avoid hard but still find a route

/** Today's best route: never cuts through a room (lecture halls, labs) unless only that reaches it, nothing else avoided. */
export const BEST: Prefs = { outdoor: 0, stairs: 0, rooms: Infinity };
export const PRESETS: { id: string; label: string; prefs: Prefs }[] = [
  { id: "best", label: "Best", prefs: BEST },
  { id: "warm", label: "Indoors", prefs: { ...BEST, outdoor: toK(0.75) } },
  { id: "easy", label: "Fewer stairs", prefs: { ...BEST, stairs: toK(0.75) } },
  { id: "stepfree", label: "Accessible", prefs: { ...BEST, stairs: Infinity } },
];
/** The preset these Prefs are, or "custom". `auto`: outdoor follows the weather, not the user, so it is not compared (nor Indoors, all outdoor). */
export const presetOf = (p: Prefs, auto = false) =>
  PRESETS.find((x) => (auto ? x.id !== "warm" : x.prefs.outdoor === p.outdoor) && x.prefs.stairs === p.stairs && x.prefs.rooms === p.rooms)?.id ?? "custom";
/** Preset id's Prefs; while outdoor is `auto`, every preset but Indoors keeps the weather's outdoor, so picking one leaves it auto. */
export const presetPrefs = (id: string, p: Prefs, auto: boolean) => {
  const x = PRESETS.find((q) => q.id === id)!.prefs;
  return auto && id !== "warm" ? { ...x, outdoor: p.outdoor } : x;
};

const times = (x: number) => `${+x.toFixed(1)}×`;
/** Outdoor slider in words: which way it leans and how far it goes for it. */
export const insideSay = (k: number) =>
  k === Infinity ? "Never goes outside"
    : Math.abs(k) < 0.05 ? "No preference: shortest way, inside or out"
    : k > 0 ? `Stays inside, even when that's up to ${times(1 + k)} longer`
    : `Goes outside, even when that's up to ${times(1 / (1 + k))} longer`;
/** Rooms slider in words (Never still cuts through a room when it is the only way in). */
export const roomsSay = (k: number) =>
  k === Infinity ? "Through rooms only when there's no other way"
    : k < 0.05 ? "No preference: cuts through rooms when shorter"
    : `Stays in corridors, even when that's up to ${times(1 + k)} longer`;
/** Stairs slider in words: what a floor of them is worth in walking (nav.ts prices a 4 m storey at 21 m: 18 s up, 14 s down). */
export const stairsSay = (k: number) =>
  k === Infinity ? "Never takes stairs or steps"
    : k < 0.05 ? "No preference: stairs when shorter"
    : `Takes stairs only if they save ${Math.round(21 * (1 + k))} m of walking a floor`;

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
/** Outdoor steps and climbs (outdoor, not step-free) cost this many times more after 1 cm or more of snow in 24 h: like Fewer stairs. */
export const ICY = 1 + toK(0.5);
export const icy = (snow24: number) => (snow24 >= 1 ? ICY : 1);
/** The route panel's line on what the weather did: "Feels like -31°: stays inside up to 3×" (unless `lean` is off: outdoor set
 *  by hand) and icy steps; "" when nothing. */
export function weatherSay(w: { feels: number; falling: unknown; snow24: number }, lean = true) {
  const k = lean ? toK(weatherLean(w)) : 0;
  return [k > 0 && `Feels like ${Math.round(w.feels)}°${w.falling ? `, ${w.falling} falling` : ""}: stays inside up to ${times(1 + k)} longer`,
    icy(w.snow24) > 1 && "outdoor steps priced as icy"].filter(Boolean).join(" · ");
}

export const ROUTE_KEY = "campusfinder.route";
/** Whether saved JSON holds an outdoor pick: set by hand, so the weather leaves it be. */
export function outdoorSaved(json: string | null) {
  try {
    const p = JSON.parse(json ?? "{}")?.prefs;
    return !!p && typeof p === "object" && "outdoor" in p;
  } catch {
    return false;
  }
}
/** Saved Prefs and pace from read() (JSON, so Never is saved as null); anything missing or bad is def's, and negative too
 *  (outdoor alone may go down to SLIDER_MIN). */
export function readRoute(read: () => string | null, def: Prefs = BEST): { prefs: Prefs; pace: Pace } {
  let v: unknown;
  try {
    v = JSON.parse(read() ?? "{}");
  } catch {
    v = {};
  }
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const p = (o.prefs && typeof o.prefs === "object" ? o.prefs : {}) as Record<string, unknown>;
  const lo = (key: keyof Prefs) => (key === "outdoor" ? OUTSIDE_MIN - 1 : 0);
  const k = (key: keyof Prefs) => (p[key] === null ? Infinity : typeof p[key] === "number" && p[key] >= lo(key) ? toK(toSlider(p[key])) : def[key]);
  const pace = typeof o.pace === "string" && Object.hasOwn(PACES, o.pace) ? (o.pace as Pace) : "normal";
  return { prefs: { outdoor: k("outdoor"), stairs: k("stairs"), rooms: k("rooms") }, pace };
}
