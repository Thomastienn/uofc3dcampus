// What a search means, when no name, kind or phrase here has its words: "somewhere to warm up my lunch" is near "heat up my food". Each word has a
// vector (data/word_vectors.bin, scripts/fetch_word_vectors.py), a text is the sum of its words', and two texts are as near as the angle between them.
// Without the file search works by words alone. Pure, so it can be tested.
import { words } from "./match.ts";

/** A word by its number in the file, the most common first; the direction of a text's words, null when it knows none. */
export interface Vectors { find: (word: string) => number | undefined; of: (words: string[]) => Float32Array | null }

/** 32-bit FNV-1a: how the file names its words. */
function hash(word: string): number {
  let x = 2166136261;
  for (let i = 0; i < word.length; i++) x = Math.imul(x ^ word.charCodeAt(i), 16777619);
  return x >>> 0;
}

/** The file: how many words, how many numbers each; then every word's hash; then its numbers, two in a byte, the low half first, -7 to 7. */
export function readVectors(file: ArrayBuffer): Vectors {
  const [n, d] = new Uint32Array(file, 0, 2), at = new Map<number, number>(), body = new Uint8Array(file, 8 + 4 * n);
  new Uint32Array(file, 8, n).forEach((h, i) => at.set(h, i));
  const find = (word: string) => at.get(hash(word));
  return {
    find,
    of(ws) {
      const v = new Float32Array(d);
      for (const w of ws) {
        const i = find(w);
        if (i === undefined) continue;
        for (let j = 0; j < d; j += 2) {
          const b = body[(i * d + j) / 2];
          v[j] += (b << 28) >> 28, v[j + 1] += (b << 24) >> 28;
        }
      }
      const size = Math.hypot(...v);
      return size ? v.map((x) => x / size) : null;
    },
  };
}
function dot(a: Float32Array, b: Float32Array): number {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
}

/** Words that say nothing of what is needed. "free", "no" and "cannot" do: "free food", "cannot sleep". */
export const SMALL = new Set(("a an the and or of for to in on at by with from is are am be do does did can could would should will i im ive my me we our us you your it its this that "
  + "there here some any somewhere anywhere get got go find need want where wheres what whats how which when who have has feel feeling late place places spot spots near nearest closest campus ucalgary uofc please").split(" "));
/** These say no more than SMALL does, but tell a phrase from another: "lost my stuff" is no "i am lost". */
const EMPTY = new Set(["someone", "something", "somebody", "thing", "things", "stuff"]);
/** The words of a text that say something, or all of them when none does. */
function told(text: string): string[] {
  const all = words(text), ws = all.filter((w) => !SMALL.has(w) && !EMPTY.has(w));
  return ws.length ? ws : all;
}

/** An unknown word from this many letters is read as known words one slip away, at most READ of them, for a little less. */
const MISTYPED = 4, READ = 4, SLIP = 0.93;
/** A text loses this much for the share of its words nobody knows. */
const LOST = 0.35;
const ABC = [..."abcdefghijklmnopqrstuvwxyz"];
/** The letters each of two words typed as one has at least. */
const PART = 3;
/** The known words that word may be: two typed as one ("boardgames"), the split whose rarer word is the most common, then those a wrong, missing, extra or swapped
 *  letter away or an f for a ph ("farmacy"), the most common first. */
function near(word: string, { find }: Vectors): string[][] {
  const out = new Map<string, number>(), put = (w: string) => { const i = find(w); if (i !== undefined) out.set(w, i); };
  for (let i = 0; i <= word.length; i++) {
    const a = word.slice(0, i), b = word.slice(i);
    if (b) put(a + b.slice(1));
    if (b.length > 1) put(a + b[1] + b[0] + b.slice(2));
    if (b[0] === "f") put(a + "ph" + b.slice(1));
    for (const c of ABC) put(a + c + b), b && put(a + c + b.slice(1));
  }
  let two: string[][] = [], least = Infinity;
  for (let i = PART; i <= word.length - PART; i++) {
    const parts = [word.slice(0, i), word.slice(i)], rarer = Math.max(...parts.map((w) => find(w) ?? Infinity));
    if (rarer < least) (least = rarer), (two = [parts]);
  }
  return [...two, ...[...out].sort((x, y) => x[1] - y[1]).map(([w]) => [w])].slice(0, READ);
}

/** Of a list found by what a search means: how well it fits, and whether the search asks for that kind of list. */
export interface Meant { fit: number; asked: boolean }
/** Finds the keys whose texts mean about what a query does: how well the best text of each fits, 1 when it says the same, and which that is (by). */
export function meaningFinder(texts: [key: string, text: string][], v: Vectors) {
  const all = texts.flatMap(([key, text]) => { const at = v.of(told(text)); return at ? [{ key, text, at }] : []; });
  return (q: string): Map<string, { fit: number; by: string }> => {
    let reads: { ws: string[]; fit: number }[] = [{ ws: [], fit: 1 }];
    for (const w of told(q)) {
      const known = v.find(w) !== undefined || w.length < MISTYPED || /\d/.test(w) ? [] : near(w, v);
      reads = reads.flatMap((r) => (known.length ? known.map((k) => ({ ws: [...r.ws, ...k], fit: r.fit * SLIP })) : [{ ws: [...r.ws, w], fit: r.fit }])).slice(0, READ * READ);
    }
    const best = new Map<string, { fit: number; by: string }>();
    for (const { ws, fit } of reads) {
      const at = v.of(ws);
      if (!at) continue;
      const k = fit * (1 - (LOST * ws.filter((w) => v.find(w) === undefined).length) / ws.length);
      for (const t of all) {
        const s = k * dot(at, t.at);
        if (s > (best.get(t.key)?.fit ?? 0)) best.set(t.key, { fit: s, by: t.text });
      }
    }
    return best;
  };
}
