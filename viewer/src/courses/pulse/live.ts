// What the How busy? panel, a building's card and the How busy map mode share: whether the panel is open, and the half hour picked.
// No React and no three.js, as the first screen reads it.
import type { MapMode } from "../../campus/modes/mapModes.ts";
import { ui, type Building } from "../../ui/store.ts";

/** picked: counted from midnight; null: now, or where no class is on the next class day at its busiest. */
let state: { open: boolean; picked: { date: string; slot: number } | null } = { open: false, picked: null };
let before: { mode: MapMode; building: Building | null } = { mode: "none", building: null };
const subs = new Set<() => void>();
const set = (patch: Partial<typeof state>) => {
  state = { ...state, ...patch };
  for (const f of [...subs]) f();
};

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
