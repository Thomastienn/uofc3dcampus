// The notes people left (keep.ts), for the cards, the list and the map, and which are the user's own, kept on this device only.
import { secret } from "../route/meet/share.ts";
import { recall, remember } from "../ui/settings/labels.ts";
import { actions, isSpot } from "../ui/store.ts";
import { keyOf, type Where } from "./find.ts";
import { shownOn, type Latest, type Note, type Page } from "./text.ts";

const KEY = "campusfinder.notes";
/** One of the user's own. id: takes it back. held: the check kept it from others. */
export interface Mine extends Note { id: string; held: boolean }
/** latest: each place's, null until they are in, the newest first. pages: what the cards opened so far have fetched, by place; null: it did not load. read: the place whose notes were asked for, new at each ask, and whether to write one. */
interface State { latest: Latest[] | null; pages: Record<string, Page | null>; mine: Mine[]; failed: boolean; read: { place: string | null; write: boolean } | null }
const readMine = (): Mine[] => { try { const m = JSON.parse(recall(KEY) ?? "[]"); return Array.isArray(m) ? m : []; } catch { return []; } };
let state: State = { latest: null, pages: {}, mine: readMine(), failed: false, read: null };
const subs = new Set<() => void>();
const set = (s: Partial<State>) => {
  if (s.mine) remember(KEY, JSON.stringify(s.mine));
  state = { ...state, ...s };
  for (const f of [...subs]) f();
};
const send = (method: string, body: unknown) =>
  fetch("/api/notes", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(20e3) }).then((r) => (r.ok ? r.json() : null), () => null);
const get = <T>(query: string): Promise<T> => fetch(`/api/notes${query}`, { signal: AbortSignal.timeout(10e3), priority: "low" }).then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))));
const eachPage = (f: (p: Page, card: string) => Page) => Object.fromEntries(Object.entries(state.pages).map(([card, p]) => [card, p && f(p, card)]));
/** One of the user's own let through since is no longer held. */
const freed = (up: Note[]) => { const n = new Set(up.map((x) => x.n)); return state.mine.some((m) => m.held && n.has(m.n)) ? { mine: state.mine.map((m) => (n.has(m.n) ? { ...m, held: false } : m)) } : {}; };
/** Without a note. Its place's next one is the latest then, where a card has it. */
function without(n: number): Pick<State, "latest" | "pages"> {
  const pages = eachPage((p) => ({ ...p, notes: p.notes.filter((x) => x.n !== n) })), all = Object.values(pages).flatMap((p) => p?.notes ?? []);
  const latest = state.latest?.flatMap((x) => { const next = x.n === n ? all.find((y) => y.place === x.place) : x; return next ? [{ ...next, count: x.count - (x.n === n ? 1 : 0) }] : []; }) ?? null;
  return { latest: latest && latest.sort((a, b) => b.n - a.n), pages };
}

let asked: Promise<void> | undefined;
const asking = new Set<string>();
export const notes = {
  get: () => state,
  subscribe(f: () => void) {
    subs.add(f);
    return () => void subs.delete(f);
  },
  /** Each place's latest, for the map and the list: fetched once, and again after it failed. */
  load: () => (asked ??= get<Latest[]>("").then((latest) => set({ latest, failed: false, ...freed(latest) }), (e) => (console.warn("no notes", e), (asked = undefined), set({ failed: true })))),
  /** The first notes of a card, or older ones than it has. Only an opened card asks. */
  async more(card: string) {
    const had = state.pages[card];
    if (asking.has(card) || had?.more === false) return;
    asking.add(card);
    try {
      const got = await get<Page>(`?of=${encodeURIComponent(card)}${had?.notes.length ? `&before=${had.notes.at(-1)!.n}` : ""}`), here = state.pages[card]?.notes ?? [];
      set({ pages: { ...state.pages, [card]: { more: got.more, notes: [...here, ...got.notes.filter((x) => !here.some((y) => y.n === x.n))] } }, ...freed(got.notes) });
    } catch (e) {
      console.warn("no notes", e);
      if (!state.pages[card]) set({ pages: { ...state.pages, [card]: null } });
    }
    asking.delete(card);
  },
  /** Whether it is up for all, held, or did not arrive. id: the same for a second try, so it goes up once. */
  async leave(id: string, place: string, text: string): Promise<"shown" | "held" | "lost"> {
    const got = (await send("POST", { id, place, text })) as (Note & { state: string }) | null;
    if (!got) return "lost";
    const { state: how, ...note } = got, held = how !== "shown" && how !== "kept";
    set({ mine: [{ ...note, id, held }, ...state.mine.filter((m) => m.n !== note.n)] });
    if (!held) {
      const was = state.latest?.find((x) => x.place === place);
      set({ latest: [{ ...note, count: (was?.count ?? 0) + (was?.n === note.n ? 0 : 1) }, ...(state.latest ?? []).filter((x) => x !== was)],
        pages: eachPage((p, card) => (shownOn(card, place) ? { ...p, notes: [note, ...p.notes.filter((x) => x.n !== note.n)] } : p)) });
    }
    return held ? "held" : "shown";
  },
  async takeBack(m: Mine): Promise<boolean> {
    if (!(await send("DELETE", { id: m.id }))) return false;
    set({ mine: state.mine.filter((x) => x !== m), ...without(m.n) });
    return true;
  },
  async report(n: number): Promise<boolean> {
    if (!(await send("PATCH", { n }))) return false;
    set(without(n));
    return true;
  },
  /** Opens the notes of the place whose card is up, to write one. */
  show: (w: Where) => set({ read: { place: keyOf(w), write: true } }),
  /** Opens a place's card at its notes. */
  open(w: Where) {
    set({ read: { place: keyOf(w), write: false } });
    if (isSpot(w)) actions.pickRoom(w);
    else actions.selectBuilding(w.id);
  },
  /** Its card closed: opened by its name again, the notes are folded. */
  closed: (place: string) => state.read?.place === place && set({ read: null }),
  newId: secret,
};
