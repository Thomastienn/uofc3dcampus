// The sliders of Route options, in the order and groups they show, each with its two ends and its value in words. Where a thing has an opposite
// the slider starts in the middle and goes both ways; else it starts at the left. Either way Best is where it starts.
import type { Prefs } from "../nav.ts";
import { roadSteer, UNSURE } from "../nav.ts";
import { BEST, insideSay, roomsSay, SLIDER_MAX, SLIDER_MIN, stairsSay, times, toK, toSlider } from "../prefs.ts";
import { UNIT } from "./prices.ts";

/** ends: what the left, the middle (of a slider that goes both ways) and the right do. at, put: the slider's place on these Prefs, and them with it moved. */
export interface Knob { id: string; label: string; ends: [string, string] | [string, string, string]; min: number; at: (p: Prefs) => number; put: (p: Prefs, v: number) => Prefs; say: (p: Prefs) => string }

const m = (x: number) => `${Math.round(x)} m`;
/** The words of a tune: at 0, in between, and on Never, which still takes one when there is hardly another way (prices.ts). */
const words = (none: string, some: (k: number) => string, never = "As few as possible") => (k: number) =>
  k === Infinity ? never : Math.abs(k) < 0.05 ? none : some(k);
const round = (unit: number, one: string) => words("No preference", (k) => `Goes ${m(unit * k)} round to skip ${one}`);
const less = "As little as possible";
const maybe = (k: number) => `Only to save ${m(UNSURE * (1 + k))}`;
const ridesSay = words("", (k) => `Elevator to save ${m(UNIT.elevators * (1 + k))} or more`, "No elevators");

/** A slider for one preference: three ends go both ways. */
const one = (key: keyof Prefs, label: string, ends: Knob["ends"], say: (k: number) => string): Knob => ({
  id: key, label, ends, min: ends.length === 3 ? SLIDER_MIN : 0, at: (p) => toSlider(p[key]), put: (p, v) => ({ ...p, [key]: toK(v) }), say: (p) => say(p[key]),
});

export const KNOBS: Record<"main" | "inside" | "ground", Knob[]> = {
  main: [
    one("outdoor", "Outside or inside", ["Outside", "Either", "Inside"], insideSay),
    // two preferences, as leaving one mostly means taking the other
    { id: "stairs", label: "Stairs or elevators", ends: ["Stairs", "Either", "Elevators"], min: SLIDER_MIN,
      at: (p) => (p.stairs ? toSlider(p.stairs) : p.elevators ? -toSlider(p.elevators) : 0),
      put: (p, v) => ({ ...p, stairs: toK(Math.max(0, v)), elevators: toK(Math.max(0, -v)) }),
      say: (p) => (p.stairs || !p.elevators ? stairsSay(p.stairs) : ridesSay(p.elevators)) },
    one("climb", "Going uphill or upstairs", ["Don't mind", "Avoid"], round(UNIT.climb, "a floor")),
  ],
  inside: [
    one("unproven", "Ways that may need a card", ["Use them", "If much shorter", "Avoid"], words(maybe(0), maybe)),
    // Best keeps out of rooms, so this one goes from there: its left is Never
    { id: "rooms", label: "Cutting through rooms", ends: ["Only if needed", "When shorter"], min: 0,
      at: (p) => SLIDER_MAX - toSlider(p.rooms), put: (p, v) => ({ ...p, rooms: toK(SLIDER_MAX - v) }), say: (p) => roomsSay(p.rooms) },
    one("inout", "Going in and out of buildings", ["Don't mind", "Avoid"], round(UNIT.inout, "a door")),
  ],
  ground: [
    one("roads", "Walking on roads", ["Roads are fine", "Paths first", "Avoid roads"],
      (k) => (k === Infinity ? less : roadSteer(k) < 1.05 ? "Same as paths" : `Paths, up to ${times(roadSteer(k))} longer`)),
    one("crossings", "Road crossings", ["Don't mind", "Avoid"], round(UNIT.crossings, "one")),
    one("rough", "Unpaved or rough paths", ["Don't mind", "Avoid"], words("No preference", (k) => `Paved, up to ${times(1 + k)} longer`, less)),
  ],
};
/** The names of the sliders not where Best has them; "" for none. */
export const tuned = (knobs: Knob[], p: Prefs) => knobs.filter((k) => k.at(p) !== k.at(BEST)).map((k) => k.label).join(", ");
