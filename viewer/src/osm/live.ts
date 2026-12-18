// The OpenStreetMap layer as the app holds it: its file, loaded when the layer is first switched on, and what is open in its
// card (OsmPanel.tsx): a spot tapped on the map, and the elements opened one from another since.
import { index, type OsmElement, type OsmFile, type OsmIndex } from "./elements.ts";

/** x, z: the spot. here: all that is there. open: the elements opened, the last one shown; none: the list of the spot. */
export interface OsmPick { x: number; z: number; here: OsmElement[]; open: OsmElement[] }
export interface OsmState { data: OsmIndex | null; failed: boolean; pick: OsmPick | null }
let state: OsmState = { data: null, failed: false, pick: null };
let loading = false;
const subs = new Set<() => void>();
const set = (s: Partial<OsmState>) => {
  state = { ...state, ...s };
  for (const f of [...subs]) f();
};

export const osm = {
  get: () => state,
  subscribe(f: () => void) {
    subs.add(f);
    return () => void subs.delete(f);
  },
  /** Fetches the file, once; a failed fetch is tried again at the next call. */
  async load() {
    if (state.data || loading) return;
    loading = true;
    set({ failed: false });
    const file = await fetch("/osm/elements.json").then((r) => r.json() as Promise<OsmFile>).catch(() => null);
    loading = false;
    set(file ? { data: index(file) } : { failed: true });
  },
  /** Opens what is at a spot: its list, or the one thing there. */
  spot: (x: number, z: number, here: OsmElement[]) => set({ pick: { x, z, here, open: here.length === 1 ? here : [] } }),
  open: (e: OsmElement) => state.pick && set({ pick: { ...state.pick, open: [...state.pick.open, e] } }),
  back: () => state.pick && set({ pick: { ...state.pick, open: state.pick.open.slice(0, -1) } }),
  close: () => void (state.pick && set({ pick: null })),
  /** Opens what is in the middle of the map, for use without a pointer. Set by layer.ts, which knows the camera. */
  middle: () => {},
};
