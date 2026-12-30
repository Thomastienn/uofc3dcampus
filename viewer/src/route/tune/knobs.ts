// The sliders of a Custom route, in the order and groups the options show them, each with its value in words.
import type { Prefs } from "../nav.ts";
import { ROAD, UNSURE } from "../nav.ts";
import { BEST, insideSay, roomsSay, SLIDER_MIN, stairsSay, times } from "../prefs.ts";
import { UNIT } from "./prices.ts";

export interface Knob { key: keyof Prefs; label: string; say: (k: number) => string; min?: number; marks?: { value: number; label: string }[] }

const m = (x: number) => `${Math.round(x)} m`;
/** The words of a tune: at 0, in between, and on Never, which still takes one when there is hardly another way (prices.ts). */
const words = (none: string, some: (k: number) => string, never = "As few as possible") => (k: number) =>
  k === Infinity ? never : Math.abs(k) < 0.05 ? none : some(k);
const round = (unit: number, one: string) => words("No preference", (k) => `Goes ${m(unit * k)} round to skip ${one}`);
const less = "As little as possible";
const maybe = (k: number) => `Only to save ${m(UNSURE * (1 + k))}`;

export const KNOBS: Record<"main" | "inside" | "ground", Knob[]> = {
  main: [
    { key: "outdoor", label: "Inside or outside", say: insideSay, min: SLIDER_MIN,
      marks: [{ value: SLIDER_MIN, label: "Outside" }, { value: 0, label: "Either" }, { value: 1, label: "Inside" }] },
    { key: "stairs", label: "Stairs", say: stairsSay },
    { key: "elevators", label: "Elevators", say: words("When quicker", (k) => `Only to save ${m(UNIT.elevators * (1 + k))} a ride`) },
    { key: "climb", label: "Going uphill or upstairs", say: round(UNIT.climb, "a floor") },
  ],
  inside: [
    { key: "rooms", label: "Cutting through rooms", say: roomsSay },
    { key: "inout", label: "Going in and out", say: round(UNIT.inout, "a door") },
    { key: "unproven", label: "Ways maybe not public", say: words(maybe(0), maybe), min: SLIDER_MIN },
  ],
  ground: [
    { key: "crossings", label: "Road crossings", say: round(UNIT.crossings, "one") },
    { key: "roads", label: "Walking on roads", say: (k) => (k === Infinity ? less : `Paths, up to ${times(ROAD + k)} longer`) },
    { key: "rough", label: "Unpaved or rough paths", say: words("No preference", (k) => `Paved, up to ${times(1 + k)} longer`, less) },
    { key: "unlit", label: "Paths not marked as lit", say: words("No preference", (k) => `Lit, up to ${times(1 + k)} longer`, less) },
  ],
};
/** The names of the sliders not where Best has them, for a closed group. */
export const tuned = (knobs: Knob[], p: Prefs) => knobs.filter(({ key }) => p[key] !== BEST[key]).map((k) => k.label).join(", ") || "As in Best";
