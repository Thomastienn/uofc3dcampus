// The findings' files as the app holds them: each fetched when a card, search or map mode first needs it, none at start-up.
import { ui } from "../ui/store.ts";
import type { Found, FoundIndex } from "./found.ts";

const json = (path: string) => fetch(path).then((r) => (r.ok ? r.json() : Promise.reject(new Error(`${path} ${r.status}`))));
let index: Promise<FoundIndex | null> | undefined;
/** Null without one: no findings were baked. Tried again on the next ask. */
export const loadIndex = () => (index ??= json("/found/index.json").then((ix: FoundIndex) => (ui.set({ foundModes: ix.modes }), ix)).catch(() => ((index = undefined), null)));

const files = new Map<string, Promise<Found | null>>();
/** data/found/<file>.json; null where there is none. Rejects when it is there and did not load, and the next ask tries again. */
export function loadFound(file: string): Promise<Found | null> {
  if (!files.has(file)) files.set(file, loadIndex().then((ix) => {
    if (!ix) files.delete(file);
    return ix?.files.includes(file) ? json(`/found/${file}.json`) : null;
  }).catch((e) => (files.delete(file), Promise.reject(e))));
  return files.get(file)!;
}
