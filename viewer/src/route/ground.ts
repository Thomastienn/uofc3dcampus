// What OpenStreetMap says of the ground a route walks (raw tags in the nav graph: scripts/nav_osm.py): what stops a wheelchair,
// which nav.ts prices on step-free routes, and the steps, crossings and cover on the way, in words. A missing tag is unknown:
// it costs nothing and is said to be neither fine nor blocked.
import type { NavEdge, NavGraph, NavNode, OsmTags } from "../../../schema/floorplan";

/** Metres a step-free route goes round rather than take something OSM says a wheelchair cannot pass, and something it calls
 *  limited. Guesses, no source read. Far under nav.ts LOCKED, so nobody is sent to a card door to miss a kerb. */
const BARRIER = 2000, LIMITED = 80;
/** Rough ground (loose, or smoothness=bad, which OSM's wiki puts past what wheelchair wheels manage) counts as this many times longer on step-free routes. A guess. */
const ROUGH = 2;
/** Share of the dislike of outside (nav.ts Prefs.outdoor above 0) a covered walkway keeps: out of the rain and snow, still cold. A guess. */
export const COVERED = 0.5;

const LOOSE = new Set(["dirt", "earth", "grass", "gravel", "ground", "mud", "pebblestone", "sand", "unpaved", "woodchips"]);
const BUMPY = new Set(["bad", "very_bad", "horrible", "very_horrible", "impassable"]);
/** Ways people walk along: a kerb on a node shared with a road is in the way of those crossing, not of the road. */
export const WALKWAY = new Set(["footway", "path", "cycleway", "pedestrian", "steps"]);
/** Roads cars drive on: OSM draws the sidewalk beside one as a way of its own. */
export const CARS = new Set(["primary", "primary_link", "secondary", "secondary_link", "tertiary", "tertiary_link", "unclassified", "residential", "service"]);

export interface Barrier { grade: "no" | "limited"; why: string }
/** What stops or hinders a wheelchair at a place with these tags; null when nothing is said. A wheelchair tag wins over the kerb's. */
export function barrier(t: OsmTags | undefined): Barrier | null {
  const what = t?.entrance ? "door" : t?.kerb ? "kerb" : "path";
  if (t?.wheelchair === "limited") return { grade: "limited", why: `${what} with limited wheelchair access` };
  if (!t || t.wheelchair === "yes" || t.wheelchair === "designated") return null;
  // a bus stop's raised kerb is the edge of its platform, beside the walk
  if (t.kerb === "raised" && t.highway !== "bus_stop") return { grade: "no", why: "raised kerb" };
  return t.wheelchair === "no" ? { grade: "no", why: `${what} a wheelchair cannot use` } : null;
}
export const rough = (t: OsmTags | undefined) => !!t && t.wheelchair !== "yes" && (LOOSE.has(t.surface) || BUMPY.has(t.smoothness));
export const covered = (t: OsmTags | undefined) => t?.covered === "yes" || t?.tunnel === "building_passage";
export const isGate = (n: NavNode) => !!n.osm?.barrier?.includes("gate");

/** Something OSM says about a stretch or spot of a route. */
export type Ground =
  | { kind: "steps"; at: NavNode; count?: number; rail?: boolean; ramp: boolean }
  | { kind: "crossing"; at: NavNode; signals?: boolean }
  | { kind: "barrier"; at: NavNode } & Barrier
  | { kind: "covered" | "rough"; meters: number };

/** What the tags of nav say: `wheel[i]`, the metres edge i costs more on step-free routes, and along(), a route's Ground. */
export function grounds(nav: NavGraph, ends: number[][]) {
  const tags = nav.edges.map((e) => (e.way === undefined ? undefined : nav.ways?.[e.way])), long = new Map<number, number>();
  for (const e of nav.edges) if (e.way !== undefined) long.set(e.way, (long.get(e.way) ?? 0) + e.meters);
  /** The barrier at node v for someone on edge i. */
  const here = (v: number, i: number) => (nav.nodes[v].kind === "exit" || WALKWAY.has(tags[i]?.highway ?? "") ? barrier(nav.nodes[v].osm) : null);
  const toll = (b: Barrier | null) => (b?.grade === "no" ? BARRIER : b ? LIMITED : 0);
  const wheel = nav.edges.map((e, i) => {
    // passing a spot takes two of its edges, half each; a way's barrier is spread along it, so its pieces add up to one
    const spots = ends[i].reduce((m, v) => m + toll(here(v, i)) / 2, 0), t = tags[i];
    return spots + (t ? toll(barrier(t)) * (e.meters / (long.get(e.way!) || 1)) : 0) + (rough(t) ? e.meters * (ROUGH - 1) : 0);
  });

  function along(path: number[], edges: number[]): Ground[] {
    const out: Ground[] = [], sum = { covered: 0, rough: 0 }, walked = new Map<number, { at: NavNode; m: number }>();
    for (const [k, i] of edges.entries()) {
      const e: NavEdge = nav.edges[i], at = nav.nodes[path[k]], t = tags[i], b = k ? here(path[k], i) ?? here(path[k], edges[k - 1]) : null;
      if (b) out.push({ kind: "barrier", at, ...b });
      // on foot from both sides: a walker along the road does not cross it
      if (k && at.osm?.highway === "crossing" && WALKWAY.has(t?.highway ?? "") && WALKWAY.has(tags[edges[k - 1]]?.highway ?? "")) out.push({ kind: "crossing", at, signals: signals({ ...t, ...at.osm }) });
      if (!t) continue;
      if (covered(t)) sum.covered += e.meters;
      if (rough(t)) sum.rough += e.meters;
      const w = walked.get(e.way!);
      if (w) w.m += e.meters;
      else walked.set(e.way!, { at, m: e.meters });
    }
    for (const [id, { at, m }] of walked) {
      const t = nav.ways![id], b = barrier(t), n = Number(t.step_count), rail = ["handrail", "handrail:left", "handrail:right", "handrail:center"].map((k) => t[k]);
      if (b) out.push({ kind: "barrier", at, ...b });
      // the count is the whole way's: said only when nearly all of it is walked
      if (t.highway === "steps") out.push({ kind: "steps", at, count: n > 0 && m > 0.9 * long.get(id)! ? n : undefined, rail: rail.includes("yes") ? true : rail.includes("no") ? false : undefined, ramp: t["ramp:wheelchair"] === "yes" });
    }
    for (const kind of ["covered", "rough"] as const) if (sum[kind]) out.push({ kind, meters: sum[kind] });
    return out;
  }
  return { tags, wheel, along };
}

/** Whether a crossing has traffic signals; undefined when its tags do not say (crossing=marked alone does not). */
export function signals(t: OsmTags): boolean | undefined {
  if (t["crossing:signals"]) return t["crossing:signals"] !== "no";
  return t.crossing === "traffic_signals" ? true : ["uncontrolled", "unmarked", "zebra"].includes(t.crossing) ? false : undefined;
}

const plural = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
/** One set of outdoor steps: "15 steps, handrail"; `where` goes after the count. */
export const stepsSay = (s: Ground & { kind: "steps" }, where = "") =>
  [(s.count ? plural(s.count, "step") : "Steps") + where, s.rail === true && "handrail", s.rail === false && "no handrail", s.ramp && "wheelchair ramp"].filter(Boolean).join(", ");

export interface GroundLine { kind: Ground["kind"]; text: string }
/** A route's Ground in lines for the panel. `stepFree`: the route avoids stairs, so what hinders a wheelchair is said too. */
export function groundSay(all: Ground[], stepFree: boolean): GroundLine[] {
  const of = <K extends Ground["kind"]>(kind: K) => all.filter((g): g is Ground & { kind: K } => g.kind === kind), out: GroundLine[] = [];
  const say = (kind: Ground["kind"], text: string | false) => void (text && out.push({ kind, text }));
  const steps = of("steps"), cross = of("crossing"), sum = (kind: "covered" | "rough") => of(kind).reduce((m, g) => m + g.meters, 0);
  if (stepFree) {
    for (const grade of ["no", "limited"] as const) {
      const why = [...new Set(of("barrier").filter((b) => b.grade === grade).map((b) => `a ${b.why}`))];
      say("barrier", why.length > 0 && `Passes ${why.join(" and ")}${grade === "no" ? ": no other way nearby" : ""}`);
    }
    say("rough", sum("rough") >= 5 && `${Math.round(sum("rough"))} m on rough ground`);
  }
  if (steps.length === 1) say("steps", stepsSay(steps[0], " outside"));
  else if (steps.length) {
    const n = steps.reduce((m, s) => m + (s.count ?? 0), 0), all = steps.every((s) => s.count), rails = steps.filter((s) => s.rail).length, bare = steps.filter((s) => s.rail === false).length;
    say("steps", [`${steps.length} sets of steps outside`, n > 0 && `${all ? "" : "at least "}${plural(n, "step")}`,
      rails > 0 && `handrail on ${rails === steps.length ? "all" : rails}`, bare > 0 && `no handrail on ${bare}`].filter(Boolean).join(", "));
  }
  const lights = cross.filter((c) => c.signals).length, none = cross.filter((c) => c.signals === false).length, unknown = cross.length - lights - none;
  if (cross.length === 1) say("crossing", `1 road crossing, ${lights ? "with signals" : none ? "without signals" : "signals not known"}`);
  else say("crossing", cross.length > 0 && `${plural(cross.length, "road crossing")}: ${[lights && `${lights} with signals`, none && `${none} without signals`, unknown && `${unknown} not known`].filter(Boolean).join(", ")}`);
  say("covered", sum("covered") >= 5 && `${Math.round(sum("covered"))} m of the way outside is covered`);
  return out;
}
