// Route preferences as the UI shows them: log-scale sliders, presets, the alternatives offered beside a route, walking pace,
// and their saved state (one localStorage key). Pure (no DOM) so it can be tested; nav.ts prices edges from Prefs.
import type { Prefs } from "./nav.ts";

/** Slider position 0..1 maps to k = 0%..800% on a log scale (k = 9^v - 1, 200% at the middle), in 20 steps; one step past 1 is Never.
 *  Log because a detour is felt as a ratio: 0 to 50% matters, 750% to 800% does not. Snapped to a step so presets compare equal. */
export const SLIDER_STEP = 0.05, SLIDER_MAX = 1 + SLIDER_STEP;
export const toK = (v: number) => {
  const i = Math.round(v / SLIDER_STEP);
  return i > 1 / SLIDER_STEP ? Infinity : 9 ** (i * SLIDER_STEP) - 1;
};
export const toSlider = (k: number) => (k === Infinity ? SLIDER_MAX : Math.min(1, Math.round(Math.log1p(k) / Math.log(9) / SLIDER_STEP) * SLIDER_STEP));
const HARD = toK(1); // 800%: avoid hard but still find a route

/** Today's best route: never cuts through a room (lecture halls, labs) unless only that reaches it, nothing else avoided. */
export const BEST: Prefs = { outdoor: 0, stairs: 0, rooms: Infinity };
export const PRESETS: { id: string; label: string; prefs: Prefs }[] = [
  { id: "best", label: "Best", prefs: BEST },
  { id: "warm", label: "Indoors", prefs: { ...BEST, outdoor: toK(0.75) } },
  { id: "easy", label: "Easy", prefs: { ...BEST, stairs: toK(0.75) } },
  { id: "stepfree", label: "Step-free", prefs: { ...BEST, stairs: Infinity } },
];
/** The preset these Prefs are, or "custom". */
export const presetOf = (p: Prefs) =>
  PRESETS.find((x) => x.prefs.outdoor === p.outdoor && x.prefs.stairs === p.stairs && x.prefs.rooms === p.rooms)?.id ?? "custom";

/** Outdoors and rooms: how much farther the route may go to avoid them. */
export const farther = (k: number) => (k === Infinity ? "Never" : k < 0.05 ? "Don't mind" : `Up to ${+(1 + k).toFixed(1)}× farther`);
/** Stairs: what a floor of them is worth in walking (nav.ts prices a 4 m storey at 12 m). */
export const stairsWorth = (k: number) => (k === Infinity ? "Never (step-free)" : k < 0.05 ? "Don't mind" : `A floor of stairs counts as ${Math.round(12 * (1 + k))} m`);

/** Extra ways shown beside a route: the same Prefs avoiding one more thing hard (not Never, so there is always a route). */
export const ALTERNATIVES: { id: "warm" | "easy"; label: string; key: keyof Prefs }[] = [
  { id: "warm", label: "Warmer", key: "outdoor" },
  { id: "easy", label: "Fewer stairs", key: "stairs" },
];
/** The Prefs of an alternative, or null when these already avoid it that hard. */
export const harder = (p: Prefs, key: keyof Prefs): Prefs | null => (p[key] >= HARD ? null : { ...p, [key]: HARD });

/** Walking pace in metres a minute, for the minutes shown. */
export const PACES = { slow: 60, normal: 80, fast: 100 } as const;
export type Pace = keyof typeof PACES;
export const minutes = (m: number, pace: Pace) => Math.max(1, Math.round(m / PACES[pace]));

export const ROUTE_KEY = "campusfinder.route";
/** Saved Prefs and pace from read() (JSON, so Never is saved as null); anything missing, bad or negative is the default. */
export function readRoute(read: () => string | null): { prefs: Prefs; pace: Pace } {
  let v: unknown;
  try {
    v = JSON.parse(read() ?? "{}");
  } catch {
    v = {};
  }
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  const p = (o.prefs && typeof o.prefs === "object" ? o.prefs : {}) as Record<string, unknown>;
  const k = (key: keyof Prefs) => (p[key] === null ? Infinity : typeof p[key] === "number" && p[key] >= 0 ? toK(toSlider(p[key])) : BEST[key]);
  const pace = typeof o.pace === "string" && Object.hasOwn(PACES, o.pace) ? (o.pace as Pace) : "normal";
  return { prefs: { outdoor: k("outdoor"), stairs: k("stairs"), rooms: k("rooms") }, pace };
}
