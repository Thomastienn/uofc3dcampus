// The start of life/: the weather at every level, as its chip and the route prices show there too, and the effects (life.ts) once
// the graphics first show any. Very low, where every first visit starts, shows none: it neither fetches nor runs them.
import { bareMap } from "../quality";
import type { Stage } from "../stage";
import { ui } from "../ui/store";
import { sayWeather } from "./conditions";
import { liveWeather, onWeather, setWeather } from "./hooks";
import { FRESH, loadWeather, override } from "./weather";

/** The buses, animals and the sidewalk plow, for ?dev to find them (dev/flyTo.ts). */
export type Effects = ReturnType<typeof import("./life").life>;

/** Call once, right after the stage is made. Returns what gives the effects, undefined until they run. */
export function startLife(st: Stage) {
  onWeather(() => ui.set({ weather: sayWeather(liveWeather()) }));
  // ?weather= instead of the feed
  const forced = override(location.search), poll = () => void loadWeather(localStorage).then(setWeather);
  if (forced) setWeather(forced);
  else (poll(), setInterval(poll, FRESH));

  let effects: Effects | undefined, asked: Promise<void> | undefined;
  st.needs((g) => bareMap(g) ? undefined : (asked ??= import("./life").then((m) => void (effects = m.life(st))).catch((e) => {
    asked = undefined; // a dropped connection: asked again at the next change
    console.error("life/", e);
  })));
  return () => effects;
}
