// The findings' spots on their way to search, and the street counts as a layer, off by default (its switch is under the map modes).
import type { Tags } from "../campus/tags.ts";
import { ui } from "../ui/store.ts";
import type { Found } from "./found.ts";
import { loadFound } from "./load.ts";
import { countTags } from "./spots.ts";

const spots = () => loadFound("spots").catch((e) => (console.warn("the findings' spots did not load", e), null));
/** Into search, which then lists again what is typed in it. */
const loadSpots = (set: (s: NonNullable<Found["spots"]>) => void) => spots().then((f) => { if (f?.spots) set(f.spots), ui.set({}); });
/** Not at start-up: when the search field is first used, or now where the link names a place. Resolves once search has what the link needs. */
export function spotsWhenAsked(set: Parameters<typeof loadSpots>[0]): Promise<void> | void {
  const q = new URLSearchParams(location.search);
  if (q.has("place") || q.has("to")) return loadSpots(set);
  addEventListener("focusin", function first(e) {
    if (!(e.target as Element).closest?.(".ui-search")) return;
    removeEventListener("focusin", first);
    void loadSpots(set);
  });
}
/** Their tags on the map, or off it. */
export async function showCounts(tags: Tags, on: boolean) {
  const f = on ? await spots() : null;
  if (ui.get().layers.counts === on) tags.counts(f ? countTags(f) : []);
}
