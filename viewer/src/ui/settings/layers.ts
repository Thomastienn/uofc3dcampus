// The On the map settings kept for next time: the layer switches and the space between floors. Pure (no DOM).
import type { Layer } from "../store.ts";

/** Kept layers, and how each starts; the rest belong to ?dev, a map mode or a test link. */
const KEPT = { ground: true, walls: true, shells: true, osm: false };
type Kept = keyof typeof KEPT;
export const LAYERS_KEY = "campusfinder.layers";
export interface Shown { layers: Record<Kept, boolean>; explode: number }
export const SHOWN: Shown = { layers: KEPT, explode: 1 };

/** Saved ones (JSON); what is missing or wrong is as it starts. */
export function readShown(saved: string | null): Shown {
  let o: { layers?: Record<string, unknown>; explode?: unknown } = {};
  try {
    o = JSON.parse(saved ?? "{}") ?? {};
  } catch {}
  const layers = Object.fromEntries(Object.entries(KEPT).map(([k, on]) => [k, typeof o.layers?.[k] === "boolean" ? o.layers[k] : on])) as Shown["layers"];
  return { layers, explode: typeof o.explode === "number" && o.explode >= 1 && o.explode <= 4 ? o.explode : 1 };
}
/** What to save of the settings in use. */
export const shownNow = (layers: Record<Layer, boolean>, explode: number): Shown =>
  ({ layers: Object.fromEntries(Object.keys(KEPT).map((k) => [k, layers[k as Kept]])) as Shown["layers"], explode });
