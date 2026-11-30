// Bridge between the three.js scene (main.ts) and the React overlay (App.tsx): main.ts writes state here and binds the actions;
// React reads the state with useSyncExternalStore and calls the actions. Kept free of three.js and React so either side can import it.

export type Layer = "ground" | "walls" | "shells" | "labels" | "exteriors" | "textures" | "graph";
export type View = "map" | "follow" | "walk";

/** A room as the UI knows it: building code and name, floor id and level, room label. */
export interface RoomRef {
  b: string;
  bName: string;
  f: string;
  level: string;
  room: string;
}

export interface UIState {
  /** Progress while buildings load or a floor plan renders; "" when idle. */
  loading: string;
  /** Load failure or missing data, shown until the page reloads. */
  error: string;
  buildings: { id: string; name: string }[];
  /** Selected building and its floors, top floor first. */
  building: { id: string; name: string; floors: { id: string; level: string }[] } | null;
  floor: string | null;
  /** Room picked in search or on the map. */
  place: RoomRef | null;
  route: { busy: boolean; msg: string; from: RoomRef; to: RoomRef; meters?: number; via?: string } | null;
  walk: { playing: boolean; s: number; max: number; speed: number; view: View; where: string; walked: number; meters: number } | null;
  drone: boolean;
  layers: Record<Layer, boolean>;
  explode: number;
  /** ?dev in the URL: graph layer, legend and counts. */
  dev: boolean;
  navKey: { label: string; color: string }[];
  navCount: string;
  /** Screen px the overlay covers at each edge; the camera centres its view in the rest. */
  insets: { top: number; bottom: number; left: number };
}

export interface Actions {
  search(q: string): RoomRef[];
  pickRoom(r: RoomRef): void;
  route(from: RoomRef, to: RoomRef): void;
  clearRoute(): void;
  clearPlace(): void;
  selectBuilding(id: string | null): void;
  showFloor(id: string | null): void;
  setLayer(l: Layer, on: boolean): void;
  setExplode(v: number): void;
  setDrone(on: boolean): void;
  setPlaying(on: boolean): void;
  scrub(s: number): void;
  nextSpeed(): void;
  setView(v: View): void;
}

let state: UIState = {
  loading: "Loading…",
  error: "",
  buildings: [],
  building: null,
  floor: null,
  place: null,
  route: null,
  walk: null,
  drone: false,
  layers: { ground: true, walls: true, shells: true, labels: true, exteriors: true, textures: true, graph: true },
  explode: 1,
  dev: false,
  navKey: [],
  navCount: "",
  insets: { top: 0, bottom: 0, left: 0 },
};
const subs = new Set<() => void>();

export const ui = {
  get: () => state,
  set(patch: Partial<UIState>) {
    state = { ...state, ...patch };
    for (const f of subs) f();
  },
  subscribe(f: () => void) {
    subs.add(f);
    return () => void subs.delete(f);
  },
};

/** Set by main.ts before the overlay mounts. */
export let actions: Actions;
export const bind = (a: Actions) => void (actions = a);
