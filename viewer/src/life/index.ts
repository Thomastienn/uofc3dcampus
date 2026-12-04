// Life on the campus: Calgary's time of day and season, wind, water, traffic. Each effect is its own file; see hooks.ts for the seams.
import type { Stage } from "../stage";
import { timeOfDay } from "./daylight";
import { night } from "./night";
import { snow } from "./snow";
import { trees } from "./trees";
import { flags } from "./flags";
import { water } from "./water";
import { cloudShadows } from "./cloudShadows";
import { train } from "./train";
import { traffic } from "./traffic";
import { buses } from "./buses";
import { birds } from "./birds";

/** Start every effect; call once, right after the stage is made. */
export function life(st: Stage) {
  timeOfDay(st);
  night(st);
  snow(st);
  trees(st);
  flags(st);
  water(st);
  cloudShadows(st);
  train(st);
  traffic(st);
  buses(st);
  birds(st);
}
