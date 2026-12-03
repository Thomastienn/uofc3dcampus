// Places search finds besides rooms: the map's bus stops, stations and car parks, plus the art, sports and residence models.
// Pure (no DOM, no three.js) so it can be tested.
import type { BuildingModel } from "../../../schema/model";
import { modelPosition } from "../campus/model.ts";
import type { Marks } from "./osmGround.ts";
import type { PoiRef } from "../ui/store.ts";
import { matchScore, ranked, START } from "./match.ts";

/** Search key: upper case without spaces or dashes. */
export const norm = (s: string) => s.toUpperCase().replace(/[\s-]+/g, "");
/** Metres from the campus centre (the world origin) a place may be to be searchable; the map reaches downtown. */
const REACH = 1500;
const MODEL_KINDS: Record<string, PoiRef["kind"]> = { ART: "art", SPT: "sport" };
/** Residence exterior models (models/<CODE>); any of them may be missing. */
const RESIDENCES = ["CR", "YA", "KA", "RU", "CD", "AU", "IH", "GL", "OL"];
const MODEL_SUBS: Partial<Record<PoiRef["kind"], string>> = { art: "Public art", sport: "Sports", residence: "Residence" };

/** A map tag's place: bus stop, station or car park (Marks). */
export const stopRef = (s: Marks["stops"][number]): PoiRef => ({ kind: "stop", name: s.name, x: s.x, z: s.z,
  sub: ["Bus stop", s.ref].filter(Boolean).join(" ") + (s.routes ? ` · Routes ${s.routes}` : "") });
export const stationRef = (s: Marks["stations"][number]): PoiRef => ({ kind: "station", name: s.name, sub: "Train station", x: s.x, z: s.z });
export const lotRef = (l: Marks["lots"][number]): PoiRef => ({ kind: "lot", name: l.name, sub: "Parking", x: l.x, z: l.z });

/** Searchable places within REACH, one per kind, name and description (OSM maps some twice). */
export function searchable(marks: Marks, models: BuildingModel[]): PoiRef[] {
  const all: PoiRef[] = [
    ...marks.stops.map(stopRef),
    ...marks.stations.map(stationRef),
    ...marks.lots.map(lotRef),
    ...models.flatMap((m): PoiRef[] => {
      const kind = RESIDENCES.includes(m.code) ? "residence" : MODEL_KINDS[m.code.split("_")[0]];
      if (!kind || !m.name) return [];
      const [x, , z] = modelPosition(m);
      return [{ kind, name: m.name, sub: MODEL_SUBS[kind]!, x, z }];
    }),
  ];
  const seen = new Set<string>();
  return all.filter((p) => {
    const k = `${p.kind}|${p.name}|${p.sub}`;
    return Math.hypot(p.x, p.z) <= REACH && !seen.has(k) && !!seen.add(k);
  });
}

/** Places whose name matches q (match.ts), or bus stops whose stop number starts with it; best first, at most 10. */
export function findPois(all: PoiRef[], query: string): PoiRef[] {
  const q = norm(query);
  if (!q) return [];
  // sub is "Bus stop <ref>[ · Routes …]", a ref like "6855|9797" when OSM merged stops
  const stop = (p: PoiRef) => p.kind === "stop" && !!/^Bus stop (\S+)/.exec(p.sub)?.[1].split(/[|;]/).some((r) => r.startsWith(q));
  return ranked(all, (p) => (stop(p) ? START : matchScore(query, p.name)), 10);
}
