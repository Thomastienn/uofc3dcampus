// What the How busy? panel, a building's card and the How busy map mode share: whether the panel is open, and the half hour picked.
// No React and no three.js, as the first screen reads it.
import type { MapMode } from "../../campus/modes/mapModes.ts";
import { ui, type Building } from "../../ui/store.ts";

/** A half hour of a day, counted from midnight. */
export interface Time { date: string; slot: number }
/** picked: null for now. */
let state: { open: boolean; picked: Time | null } = { open: false, picked: null };
let before: { mode: MapMode; building: Building | null } = { mode: "none", building: null };
const subs = new Set<() => void>();
const set = (patch: Partial<typeof state>) => {
  state = { ...state, ...patch };
  for (const f of [...subs]) f();
};

/** A time in a link ("2027-01-12.28"); a day that is over by then shows the reader's own (PulsePanel.tsx). */
export const timeText = (t: Time | null) => (t ? `${t.date}.${t.slot}` : "");
export function readTime(text = ""): Time | null {
  const [, date, slot] = /^(\d{4}-\d\d-\d\d)\.(\d\d?)$/.exec(text) ?? [];
  const t = Date.parse(`${date}T00:00Z`), real = !Number.isNaN(t) && new Date(t).toISOString().startsWith(date); // not Feb 31
  return real && +slot < 48 ? { date, slot: +slot } : null;
}

export const busy = {
  get: () => state,
  subscribe(f: () => void) {
    subs.add(f);
    return () => void subs.delete(f);
  },
  pick: (picked: typeof state.picked) => set({ picked }),
  /** Opens or closes the panel. The map shows the same meanwhile, then what it showed before, but stays for a building picked on it.
   *  Opened over the busy map, it starts at the time that map shows. */
  show(open: boolean) {
    if (open === state.open) return;
    const s = ui.get();
    if (open) {
      before = { mode: s.mapMode, building: s.building };
      set({ open, picked: s.mapMode === "busy" ? state.picked : null });
      ui.set({ mapMode: "busy" });
      return;
    }
    const looking = s.building !== before.building && !s.place && !s.route;
    set({ open });
    if (s.mapMode === "busy" && !looking) ui.set({ mapMode: before.mode });
  },
};

let mode: MapMode = "none";
ui.subscribe(() => {
  const was = mode;
  mode = ui.get().mapMode;
  if (was === "busy" && mode !== "busy" && state.picked) set({ picked: null });
});
