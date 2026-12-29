// How many trees and parked cars the Graphics tab offers, and what turning Scenery on brings. Pure (no DOM).
import { PRESETS, type Graphics } from "../../quality.ts";

export const AMOUNT = { none: "None", few: "Few", some: "Some", all: "All" };
type Amount = keyof typeof AMOUNT;
/** The share drawn for each. */
export const SHARES: Record<"trees" | "cars", Record<Amount, number>> = { trees: { none: 0, few: 0.35, some: 0.6, all: 1 }, cars: { none: 0, few: 0.25, some: 0.5, all: 1 } };
export const amountOf = (k: keyof typeof SHARES, share: number) => (Object.keys(AMOUNT) as Amount[]).find((a) => SHARES[k][a] === share)!;

/** g with Scenery on or off: on shows some trees and cars at once, where g had none. */
export const withScenery = (g: Graphics, scenery: boolean): Graphics =>
  ({ ...g, scenery, ...(scenery && !g.trees && !g.cars && { trees: PRESETS.low.trees, cars: PRESETS.low.cars }) });
