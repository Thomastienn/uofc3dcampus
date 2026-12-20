// Model categories the Settings switches show and hide, to spare a slow device the drawing, and their saved state (one localStorage key).
// Pure (no DOM) so it can be tested; apply.ts shows and hides stage.ts part(kind) groups and campus/selection/shown.ts, by code, the exterior models.

import { switches } from "./labels.ts";

export const MODEL_KINDS = {
  buildings: "Buildings", surroundings: "Surrounding buildings", art: "Public art", structures: "Bridges and small structures", sports: "Sports facilities",
  indoor: "Indoor furniture", trees: "Trees", cars: "Parked cars", traffic: "Moving cars and buses", trains: "Trains",
  stops: "Bus stops", furniture: "Street furniture", signals: "Traffic lights and signs", birds: "Birds", animals: "Animals",
} as const;
export type ModelKind = keyof typeof MODEL_KINDS;
export type Models = Record<ModelKind, boolean>;
export const MODELS_KEY = "campusfinder.models";

const model = switches(MODEL_KINDS);
export const allModels: (on: boolean) => Models = model.all;
/** Kinds the Graphics settings own (Trees, Parked cars, Traffic): no Models switch, so a saved off from before is ignored. */
export const GRAPHICS_KINDS: ModelKind[] = ["trees", "cars", "traffic"];
export const readModels = (read: () => string | null): Models => ({ ...model.read(read), ...Object.fromEntries(GRAPHICS_KINDS.map((k) => [k, true])) });

/** The switch an exterior model (models/<CODE>/) is under, by its code's prefix; stations (STN_) count as buildings. */
export function exteriorKind(code: string): ModelKind {
  if (code.startsWith("ART_")) return "art";
  if (code.startsWith("SPT_")) return "sports";
  if (code.startsWith("BR_") || code.startsWith("STR_")) return "structures";
  return "buildings";
}
