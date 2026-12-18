// Map tag categories the Settings switches show and hide, and their saved state (one localStorage key).
// Pure (no DOM) so it can be tested; main.ts sets a `no-<kind>` class on the tag layer per hidden kind (style.css).

export const LABEL_KINDS = {
  building: "Buildings", room: "Rooms", washroom: "Washrooms", water: "Water",
  microwave: "Microwaves", place: "Food, shops and services", residence: "Residences",
  stop: "Bus stops", station: "Train stations", lot: "Parking", scooter: "Shared scooters and e-bikes",
} as const;
export type LabelKind = keyof typeof LABEL_KINDS;
export type Labels = Record<LabelKind, boolean>;
export const LABELS_KEY = "campusfinder.labels";

/** Off until someone turns it on: it asks the operators' feeds each minute. */
const OPT_IN: LabelKind[] = ["scooter"];

/** Helpers for a set of category switches saved as one JSON object: the labels here, the models in models.ts. optIn: kinds off until turned on. */
export function switches<K extends string>(names: Record<K, string>, optIn: K[] = []) {
  const kinds = Object.keys(names) as K[];
  const of = (on: (k: K) => boolean) => Object.fromEntries(kinds.map((k) => [k, on(k)])) as Record<K, boolean>;
  return {
    /** Every category on or off: the group's main switch. */
    all: (on: boolean) => of(() => on),
    /** Saved switches from read() (JSON); a kind missing or not a boolean is on (optIn: off), and so is all of it when read() throws or the JSON is bad. */
    read(read: () => string | null) {
      let v: unknown;
      try {
        v = JSON.parse(read() ?? "{}");
      } catch {
        v = {};
      }
      const o = (v && typeof v === "object" ? v : {}) as Record<string, unknown>;
      return of((k) => (typeof o[k] === "boolean" ? (o[k] as boolean) : !optIn.includes(k)));
    },
  };
}

const label = switches(LABEL_KINDS, OPT_IN);
export const allLabels: (on: boolean) => Labels = label.all;
export const readLabels: (read: () => string | null) => Labels = label.read;
