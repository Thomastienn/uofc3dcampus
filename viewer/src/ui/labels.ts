// Map tag categories the Settings switches show and hide, and their saved state (one localStorage key).
// Pure (no DOM) so it can be tested; main.ts sets a `no-<kind>` class on the tag layer per hidden kind (style.css).

export const LABEL_KINDS = {
  building: "Buildings", room: "Rooms", washroom: "Washrooms", water: "Water",
  microwave: "Microwaves", place: "Food, shops and services", residence: "Residences",
  stop: "Bus stops", station: "Train stations", lot: "Parking",
} as const;
export type LabelKind = keyof typeof LABEL_KINDS;
export type Labels = Record<LabelKind, boolean>;
export const LABELS_KEY = "campusfinder.labels";

const kinds = Object.keys(LABEL_KINDS) as LabelKind[];
const labels = (on: (k: LabelKind) => boolean) => Object.fromEntries(kinds.map((k) => [k, on(k)])) as Labels;

/** Every category on or off: the Labels switch. */
export const allLabels = (on: boolean) => labels(() => on);
/** The Labels switch shows on while any category is. */
export const anyLabels = (l: Labels) => kinds.some((k) => l[k]);

/** Saved switches from read() (JSON); a kind missing or not a boolean is on, and so is all of it when read() throws or the JSON is bad. */
export function readLabels(read: () => string | null): Labels {
  let v: unknown;
  try {
    v = JSON.parse(read() ?? "{}");
  } catch {
    v = {};
  }
  const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
  return labels((k) => (typeof o[k] === "boolean" ? (o[k] as boolean) : true));
}
