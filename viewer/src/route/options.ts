// The routes offered for a new destination: the best on the user's Prefs, the same avoiding outside or stairs hard, then other
// ways found by making the routes so far cost more (DETOUR), so each one offered is a different way, not a near copy.
import type { NavNode } from "../../../schema/floorplan";
import type { Entry, Prefs } from "./nav.ts";
import type { Ground } from "./ground.ts";
import { ALTERNATIVES, harder } from "./prefs.ts";

/** A found route as navigator() returns it. */
export interface Found { meters: number; outside: number; stairs: number; seconds: number; locked: NavNode[]; unsure: NavNode[]; emergency: NavNode[]; entries: Entry[]; closed: string[]; ground: Ground[]; areas: string[]; cost: number; nodes: NavNode[]; short?: boolean; stuck?: boolean }
/** One way offered: "best" is on the user's Prefs; "card" goes through a building closed then (for card holders). */
export interface RouteOption extends Found { kind: "best" | "warm" | "easy" | "other" | "card" }
/** A route on prefs; detour: node ids whose edges cost more (nav.ts DETOUR). */
export type Find = (prefs: Prefs, detour?: ReadonlySet<string>) => Found | null;

export const OPTIONS = 3;
/** Sharing more than this of its length with a way already offered: not another way. */
export const SAME = 0.7;
/** Another way takes at most this much longer than the best, and the extra is at least SLACK_S (short routes). */
const SLOWER = 1.4, SLACK_S = 90;
/** Tries for another way; each one rejected also costs more on the next. */
const TRIES = 3;

/** Walking time at the normal pace (80 m/min), with the climbing and elevators. */
const time = (r: Found) => (r.meters / 80) * 60 + r.seconds;
const pair = (a: NavNode, b: NavNode) => (a.id < b.id ? `${a.id} ${b.id}` : `${b.id} ${a.id}`);
const len = (a: NavNode, b: NavNode) => Math.hypot(a.point[0] - b.point[0], a.point[1] - b.point[1]);
/** Share of r's length walked on edges of `of` (0..1). */
export function shared(r: Found, of: Found): number {
  const edges = new Set(of.nodes.slice(1).map((n, i) => pair(of.nodes[i], n)));
  let all = 0, both = 0;
  r.nodes.slice(1).forEach((n, i) => {
    const m = len(r.nodes[i], n);
    all += m;
    if (edges.has(pair(r.nodes[i], n))) both += m;
  });
  return all ? both / all : 1;
}

/** Up to `max` ways, the best first; [] when there is no route at all. */
export function routeOptions(find: Find, prefs: Prefs, max = OPTIONS): RouteOption[] {
  const best = find(prefs);
  if (!best) return [];
  const out: RouteOption[] = [{ ...best, kind: "best" }];
  const fresh = (r: Found | null): r is Found => !!r && out.every((o) => shared(r, o) < SAME);
  for (const { id, key } of ALTERNATIVES) {
    if (out.length >= max) return out;
    const p = harder(prefs, key), r = p && find(p);
    const better = r && (key === "outdoor" ? r.outside < best.outside - 20 : r.stairs < best.stairs);
    if (better && fresh(r)) out.push({ ...r, kind: id });
  }
  const detour = new Set(out.flatMap((o) => o.nodes.map((n) => n.id)));
  for (let i = 0; i < TRIES && out.length < max; i++) {
    const r = find(prefs, detour);
    if (!r) break;
    if (fresh(r) && time(r) <= Math.max(time(best) * SLOWER, time(best) + SLACK_S)) out.push({ ...r, kind: "other" });
    r.nodes.forEach((n) => detour.add(n.id));
  }
  return out;
}
