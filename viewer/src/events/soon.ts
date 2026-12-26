// What the Events button says, and the events pinned on the map while their list is open (EventsPanel.tsx). In the first screen's code, as the
// button is: types only from anything bigger.
import type { BuildingRef, Spot } from "../ui/store.ts";

/** A place with events. text: the title of the soonest one there. */
export interface Pin { w: Spot | BuildingRef; text: string; open: () => void }
let state: { label: string; pins: Pin[] | null } = { label: "Events", pins: null };
const subs = new Set<() => void>();
export const soon = {
  get: () => state,
  subscribe(f: () => void) {
    subs.add(f);
    return () => void subs.delete(f);
  },
  /** pins: null while the list is closed. */
  set(s: Partial<typeof state>) {
    state = { ...state, ...s };
    for (const f of [...subs]) f();
  },
};
