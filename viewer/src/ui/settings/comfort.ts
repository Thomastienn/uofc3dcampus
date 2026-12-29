// How the map reads and moves for whom uses it, whatever the graphics: how big its labels are, and how fast and wide the view is in Explore 3D. Pure (no DOM).

export const LABEL_SIZES = { small: "Small", normal: "Normal", large: "Large" } as const;
export const LOOK_SPEEDS = { slow: "Slow", normal: "Normal", fast: "Fast" } as const;
export const VIEWS = { narrow: "Narrow", normal: "Normal", wide: "Wide" } as const;
export interface Comfort { labels: keyof typeof LABEL_SIZES; look: keyof typeof LOOK_SPEEDS; view: keyof typeof VIEWS }
export const COMFORT_KEY = "campusfinder.comfort";
export const COMFORT: Comfort = { labels: "normal", look: "normal", view: "normal" };

/** Of the size, speed or angle each stands for as designed. */
export const LABEL_SCALE: Record<Comfort["labels"], number> = { small: 0.85, normal: 1, large: 1.3 };
export const LOOK_SCALE: Record<Comfort["look"], number> = { slow: 0.55, normal: 1, fast: 1.7 };
export const VIEW_SCALE: Record<Comfort["view"], number> = { narrow: 0.8, normal: 1, wide: 1.2 };

/** Saved picks (JSON); a missing or unknown one is Normal. */
export function readComfort(saved: string | null): Comfort {
  let o: Partial<Record<keyof Comfort, unknown>> = {};
  try {
    o = JSON.parse(saved ?? "{}") ?? {};
  } catch {}
  const pick = <K extends string>(v: unknown, names: Record<K, string>) => (typeof v === "string" && Object.hasOwn(names, v) ? (v as K) : ("normal" as K));
  return { labels: pick(o.labels, LABEL_SIZES), look: pick(o.look, LOOK_SPEEDS), view: pick(o.view, VIEWS) };
}
