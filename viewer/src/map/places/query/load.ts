// The phrases for what people need (needs.ts) and what words mean (meaning.ts) on their way to search: two files of 0.9 MB, so not at
// start-up but once someone searches (ui/search/used.ts).
import { ui } from "../../../ui/store.ts";
import { readVectors, type Vectors } from "./meaning.ts";
import { needFinder, type Phrases } from "./needs.ts";

/** Each null when it did not load: without vectors a guess goes by words alone, without phrases there is none. */
export interface Wording { phrases: Phrases | null; vectors: Vectors | null }

/** Into search, which then lists again what is typed in it. */
export async function loadWording(set: (needs: ReturnType<typeof needFinder>) => void) {
  const failed = (e: unknown) => (console.warn("search guesses less well", e), null);
  const [phrases, vectors] = await Promise.all([
    fetch("/needs_manual.json").then((r) => r.json() as Promise<Phrases>).catch(failed),
    fetch("/word_vectors.bin").then((r) => new Response(r.body!.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer()).then(readVectors).catch(failed),
  ]);
  if (phrases) set(needFinder(phrases, vectors));
  ui.set({ wording: { phrases, vectors } });
}
