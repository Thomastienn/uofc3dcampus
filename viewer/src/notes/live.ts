// The notes people left (keep.ts), for the cards, the list and the map, and which are the user's own, kept on this device only.
import { secret } from "../route/meet/share.ts";
import { recall, remember } from "../ui/settings/labels.ts";
import { actions, isSpot } from "../ui/store.ts";
import { keyOf, type Where } from "./find.ts";
import type { Note } from "./text.ts";

const KEY = "campusfinder.notes";
/** One of the user's own. id: takes it back. held: the check kept it from others. */
export interface Mine extends Note { id: string; held: boolean }
/** notes: null until they are in; the latest first. read: the place whose card was opened to read its notes, so they are open on it. */
interface State { notes: Note[] | null; mine: Mine[]; failed: boolean; read: string | null }
const readMine = (): Mine[] => { try { const m = JSON.parse(recall(KEY) ?? "[]"); return Array.isArray(m) ? m : []; } catch { return []; } };
let state: State = { notes: null, mine: readMine(), failed: false, read: null };
const subs = new Set<() => void>();
const set = (s: Partial<State>) => {
  if (s.mine) remember(KEY, JSON.stringify(s.mine));
  state = { ...state, ...s };
  for (const f of [...subs]) f();
};
const send = (method: string, body: unknown) =>
  fetch("/api/notes", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(20e3) }).then((r) => (r.ok ? r.json() : null), () => null);
const without = (n: number) => (state.notes ?? []).filter((x) => x.n !== n);

let asked: Promise<void> | undefined;
export const notes = {
  get: () => state,
  subscribe(f: () => void) {
    subs.add(f);
    return () => void subs.delete(f);
  },
  /** Fetched once; asked for again after it failed. One of the user's own let through since is no longer held. */
  load: () => (asked ??= fetch("/api/notes", { signal: AbortSignal.timeout(10e3), priority: "low" })
    .then((r) => (r.ok ? (r.json() as Promise<Note[]>) : Promise.reject(new Error(String(r.status)))))
    .then((all) => {
      const up = new Set(all.map((x) => x.n));
      set({ notes: all, failed: false, ...(state.mine.some((m) => m.held && up.has(m.n)) && { mine: state.mine.map((m) => (up.has(m.n) ? { ...m, held: false } : m)) }) });
    }, (e) => (console.warn("no notes", e), (asked = undefined), set({ failed: true })))),
  /** Whether it is up for all, held, or did not arrive. id: the same for a second try, so it goes up once. */
  async leave(id: string, place: string, text: string): Promise<"shown" | "held" | "lost"> {
    const got = (await send("POST", { id, place, text })) as (Note & { state: string }) | null;
    if (!got) return "lost";
    const { state: how, ...note } = got, held = how !== "shown" && how !== "kept";
    set({ mine: [{ ...note, id, held }, ...state.mine.filter((m) => m.n !== note.n)], ...(!held && { notes: [note, ...without(note.n)] }) });
    return held ? "held" : "shown";
  },
  async takeBack(m: Mine): Promise<boolean> {
    if (!(await send("DELETE", { id: m.id }))) return false;
    set({ mine: state.mine.filter((x) => x !== m), notes: without(m.n) });
    return true;
  },
  async report(n: number): Promise<boolean> {
    if (!(await send("PATCH", { n }))) return false;
    set({ notes: without(n) });
    return true;
  },
  /** Opens a place's card at its notes. */
  open(w: Where) {
    set({ read: keyOf(w) });
    if (isSpot(w)) actions.pickRoom(w);
    else actions.selectBuilding(w.id);
  },
  /** Its card closed: opened by its name again, the notes are folded. */
  closed: (place: string) => state.read === place && set({ read: null }),
  newId: secret,
};
