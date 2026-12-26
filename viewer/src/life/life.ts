// Life on the campus: Calgary's time of day and season, wind, water, traffic, animals. Each effect is its own file; see hooks.ts for the seams.
import type { Stage } from "../stage";
import { timeOfDay } from "./light/daylight";
import { grade } from "./light/grade";
import { night } from "./light/night";
import { signals } from "./light/signals";
import { grass } from "./nature/grass";
import { snow } from "./winter/snow";
import { banks } from "./winter/banks";
import { plows } from "./winter/plow";
import { trees } from "./nature/trees";
import { leaves } from "./nature/leaves";
import { litter } from "./nature/litter";
import { falling } from "./nature/falling";
import { flags } from "./nature/flags";
import { water } from "./nature/water";
import { cloudShadows } from "./light/cloudShadows";
import { train } from "./movers/train";
import { traffic } from "./movers/cars/traffic";
import { buses } from "./movers/buses";
import { birds } from "./movers/birds";
import { animals } from "./animals";
import { blades } from "./blades";
import { nearBlades } from "./nature/blades/blades";
import { precip } from "./nature/precip";
import { liveWeather, onClock, setWeather } from "./hooks";
import { FRESH, loadWeather, override, type Weather } from "./weather";
import { sayWeather } from "./conditions";
import { ui } from "../ui/store";

/** Start every effect; call once, right after the stage is made. Returns the buses, animals and the sidewalk plow, for ?dev to find them. */
export function life(st: Stage) {
  timeOfDay(st);
  night(st);
  signals(st);
  grass(st);
  snow(st); // after grass: afterNormal runs snow's mask before grass so full-snow pixels skip grass, then snow mixes before litter
  banks(st);
  trees(st);
  leaves(st);
  litter(st); // inserted before lighting: over the lawns and the snow
  falling(st);
  flags(st);
  water(st);
  blades(st);
  nearBlades(st);
  cloudShadows(st);
  train(st);
  traffic(st);
  const bus = buses(st);
  birds(st);
  const animal = animals(st);
  const plow = plows(st);
  const fall = precip(st);
  grade(); // after every other edit of the lit surfaces
  // the chip and the fall's amount hear every poll (onClock only what changes the scene), and the Season pick
  const say = () => (ui.set({ weather: sayWeather(liveWeather()) }), fall());
  onClock(say);
  // the weather last, so every effect above hears of it; ?weather= instead of the feed
  const got = (w: Weather | null) => (setWeather(w), say());
  const forced = override(location.search), poll = () => void loadWeather(localStorage).then(got);
  if (forced) got(forced);
  else (poll(), setInterval(poll, FRESH));
  return { bus, animal, plow };
}
