// Places search finds besides rooms: the map's bus stops, stations and car parks, plus the art, sports and residence models.
// Pure (no DOM, no three.js) so it can be tested.
import type { BuildingModel } from "../../../../schema/model";
import { OSM } from "../../campus/facts/placeSources.ts";
import { modelPosition } from "../../campus/model.ts";
import type { Marks } from "../ground/osmGround.ts";
import type { PoiRef, Spot } from "../../ui/store.ts";

/** Metres from the campus centre (the world origin) a place may be to be searchable; the map reaches downtown. */
const REACH = 1500;
const MODEL_KINDS: Record<string, PoiRef["kind"]> = { ART: "art", SPT: "sport" };
/** Residence exterior models (models/<CODE>); any of them may be missing. */
const RESIDENCES = ["CR", "YA", "KA", "RU", "CD", "AU", "IH", "GL", "OL"];
const MODEL_SUBS: Partial<Record<PoiRef["kind"], string>> = { art: "Public art", sport: "Sports", residence: "Residence" };

/** Kinds whose point is one of something large, so it does not say where in it someone stands. */
const AREAS: PoiRef["kind"][] = ["lot", "loop", "closed", "sport", "residence", "station", "venue", "outdoor", "locker"];
/** Whether a place is one spot the user can say they stand at ("I'm here"): not an area, nor known only by its building,
 *  nor their own location. */
export const exactSpot = (p: Spot) => !("kind" in p) || (!p.within && !(p.kind === "printer" && !p.room) && p.kind !== "here" && !AREAS.includes(p.kind));

/** A map tag's place: bus stop, station or car park (Marks). */
export const stopRef = (s: Marks["stops"][number]): PoiRef => ({ kind: "stop", name: s.name, x: s.x, z: s.z,
  sub: ["Bus stop", s.ref].filter(Boolean).join(" ") + (s.routes ? ` · Routes ${s.routes}` : "") });
export const stationRef = (s: Marks["stations"][number]): PoiRef => ({ kind: "station", name: s.name, sub: "Train station", x: s.x, z: s.z });
export const lotRef = (l: Marks["lots"][number]): PoiRef => ({ kind: "lot", name: l.name, sub: l.sub ?? "Parking", x: l.x, z: l.z });

/** A place, with the code of the exterior model it was made from (a residence, art, a sports facility): a tap on that model opens it (campus/tags.ts). */
export type ModelPlace = PoiRef & { model?: string };

/** Searchable places within REACH, one per kind, name and description (OSM maps some twice). */
export function searchable(marks: Marks, models: BuildingModel[]): ModelPlace[] {
  const all: ModelPlace[] = [
    ...marks.stops.map(stopRef),
    ...marks.stations.map(stationRef),
    ...marks.lots.map(lotRef),
    ...models.flatMap((m): ModelPlace[] => {
      const kind = RESIDENCES.includes(m.code) ? "residence" : MODEL_KINDS[m.code.split("_")[0]];
      if (!kind || !m.name) return [];
      const [x, , z] = modelPosition(m);
      return [{ kind, name: m.name, sub: MODEL_SUBS[kind]!, x, z, model: m.code, ...(kind === "residence" ? { spotId: m.code } : !m.approx && { credit: OSM.what }) }];
    }),
  ];
  const seen = new Set<string>();
  return all.filter((p) => {
    const k = `${p.kind}|${p.name}|${p.sub}`;
    return Math.hypot(p.x, p.z) <= REACH && !seen.has(k) && !!seen.add(k);
  });
}
