// Kinds of a model family (models/<family>/variants.json, written by the propkit build scripts) and a stable pick among them.
// Pure (no DOM, no three.js) so it can be tested.

/** One kind: relative frequency, paints the instance colour tints the near-white body with (none: white), tree scale range. */
export interface Variant { kind: string; weight: number; paints?: string[]; scale?: [number, number] }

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
