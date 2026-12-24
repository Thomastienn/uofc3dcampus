// "Where am I?" as it is played: the spots, the guesses so far, and where it was opened from. While `on`, GameHUD stands in for Explore's
// own controls, so nothing is switched off that leaving would have to put back. Only the best total is kept, on this device.
import { once } from "../../bin.ts";
import { actions, ui } from "../../ui/store.ts";
import { recall, remember } from "../../ui/settings/labels.ts";
import type { Point } from "../motion";
import { drops, metres, newSeed, points, ROUNDS, type Drop } from "./rounds.ts";

const BEST = "whereami-best";
const FAILED = "The game did not load. Check your connection and try again.";
/** The outdoor spots, fetched when a game is first opened. */
const list = once<{ spots: number[][] }>("/drop_spots.json");
/** moving: on the way to the round's spot; lost: its floor did not load. inExplore: opened from Explore 3D, and left back to it.
 *  frame: the ground a spot can lie on. best: the best total before this game, null for the first one. */
export interface Game { on: boolean; seed: string; spots: Drop[]; guesses: Point[]; round: number; moving: boolean; lost: boolean; inExplore: boolean;
  frame: { x: number; z: number; width: number; depth: number }; best: number | null }
let state: Game = { on: false, seed: "", spots: [], guesses: [], round: 0, moving: false, lost: false, inExplore: false, frame: { x: 0, z: 0, width: 1, depth: 1 }, best: null };
const subs = new Set<() => void>();
const set = (s: Partial<Game>) => {
  state = { ...state, ...s };
  for (const f of [...subs]) f();
};

export const total = ({ spots, guesses }: Pick<Game, "spots" | "guesses">) => guesses.reduce((sum, p, i) => sum + points(metres(p, spots[i])), 0);

async function drop() {
  const spot = state.spots[state.round];
  set({ moving: true, lost: false });
  await ui.get().explore?.stand(spot);
  if (state.on && state.spots[state.round] === spot) set({ moving: false, lost: !!ui.get().explore?.failed });
}

export const game = {
  get: () => state,
  subscribe(f: () => void) {
    subs.add(f);
    return () => void subs.delete(f);
  },
  /** A new game, or a friend's by its seed. */
  async start(seed?: string) {
    const file = await list().catch(() => null);
    if (!file) return ui.set({ error: FAILED });
    if (ui.get().error === FAILED) ui.set({ error: "" });
    const { spots } = file;
    const inExplore = state.on ? state.inExplore : !!ui.get().explore;
    if (!ui.get().explore) actions.setExplore(true);
    if (!ui.get().explore) return;
    const xs = spots.map(([x]) => x), zs = spots.map(([, z]) => z), [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
    const id = seed || newSeed(), best = recall(BEST);
    set({ on: true, seed: id, spots: drops(id, spots), guesses: [], round: 0, inExplore, best: best === null ? null : Number(best) || 0,
      frame: { x: (x0 + x1) / 2, z: (z0 + z1) / 2, width: x1 - x0 + 60, depth: z1 - z0 + 60 } });
    await drop();
  },
  /** Back to where the round started, also when its floor did not load. */
  drop,
  guess(p: Point) {
    if (state.guesses.length > state.round) return;
    set({ guesses: [...state.guesses, p] });
    if (state.guesses.length === ROUNDS && total(state) > (state.best ?? -1)) remember(BEST, String(total(state)));
  },
  /** On to the next round; after the last one, to the total. */
  next() {
    set({ round: state.round + 1 });
    if (state.round < ROUNDS) void drop();
  },
  /** Back to where it was opened from. Explore's own controls return with it. */
  leave() {
    if (!state.inExplore) actions.setExplore(false);
    set({ on: false });
  },
  /** Explore was left another way (Esc, the browser's Back): the game went with it. */
  ended: () => void (state.on && set({ on: false })),
};
