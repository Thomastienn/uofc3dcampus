// Kinds of a model family (models/<family>/variants.json, written by the propkit build scripts) and a stable pick among them.
// Pure (no DOM, no three.js) so it can be tested.

/** One kind: relative frequency, paints the instance colour tints the near-white body with (none: white), tree scale range,
 *  tree model height (m) and group ("c" conifer, "b" broadleaf). */
export interface Variant { kind: string; weight: number; paints?: string[]; scale?: [number, number]; h?: number; group?: string }

/** Stable 0..1 (exclusive) from a position, so a reload shows the same picks; salt gives independent draws at one spot. */
export function hash(x: number, z: number, salt = 0) {
  const s = Math.sin(x * 12.9898 + z * 78.233 + salt * 37.719) * 43758.5453;
  return s - Math.floor(s);
}

/** The variant u (0..1) lands on, each taking a share of 0..1 by weight; weight-0 kinds are never picked. */
export function pick<V extends { weight: number }>(vs: readonly V[], u: number): V {
  let r = u * vs.reduce((s, v) => s + v.weight, 0), last = vs[0];
  for (const v of vs) {
    if (v.weight > 0) last = v;
    if ((r -= v.weight) < 0) return v;
  }
  return last; // u = 1 or rounding
}

/** A tree's kind at (x, z): `want` names a kind, or a group ("c", "b") to pick within by weight, or "" for any kind. */
export function pickTree<V extends Variant>(vs: readonly V[], x: number, z: number, want = ""): V {
  const pool = vs.filter((v) => v.kind === want);
  if (!pool.length) pool.push(...vs.filter((v) => !want || v.group === want));
  return pick(pool.length ? pool : vs, hash(x, z));
}

/** A crown's width over the tree's height, by group: the middle half of the 14,400 crowns in the LiDAR canopy (data/ref/canopy.npy) is 0.85 to 1.19
 *  for a broadleaf and 0.72 to 0.99 for a conifer, less about 1.5 m that a 1 m canopy smears; the models are 0.68 and 0.39. A model is widened to it, but by WIDEST at most, so its kind still shows. */
const CROWN_WIDTH: Record<string, number> = { b: 0.92, c: 0.58 }, WIDEST = 1.6;
/** How much wider to draw a tree of that group whose model is `slim` wide over its height; u: 0..1, its own share of the spread. */
export const wider = (group: string | undefined, slim: number, u: number) =>
  Math.min(WIDEST, Math.max(1, ((CROWN_WIDTH[group ?? ""] ?? 0) * (0.85 + 0.3 * u)) / slim));
