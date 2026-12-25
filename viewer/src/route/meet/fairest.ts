// Which places are the fairest to meet at, for people who start in different spots. Fairest: the longest of their walks is as
// short as it can be, in the whole minutes shown, as nobody can meet before the last one is there; ties go to the least walking
// by all of them together. So one person never walks 9 minutes to save the others 1 each. Pure (no DOM, no three.js).
import type { Reach } from "../reach/search.ts";

/** One person: every walk from where they are, and its minutes (reach/search.ts reachMinutes: Infinity for no way, a card door or a
 *  building closed by then). */
export interface Person { reach: Reach; min: Float64Array }
/** A place all of them can walk to: per person the whole minutes, the metres and the graph node the walk ends at. longest: when the last one is
 *  there; total: everyone's minutes, unrounded. */
export interface Meeting<T> { place: T; walks: { minutes: number; meters: number; node: number }[]; longest: number; total: number }

/** Minutes as the route panel shows them (prefs.ts minutes). */
const whole = (min: number) => Math.max(1, Math.round(min));

/** The places everyone can get to, fairest first. `ends`: the nodes a walk to the place may end at (one, or a building's ways in).
 *  open: whether it is open when the last one is there, that many minutes from now. shut: how many were left out for being closed.
 *  stuck: the people (by index) with no way to any of the places. */
export function fairest<T>(places: { place: T; ends: number[] }[], people: Person[], open: (place: T, minutes: number) => boolean) {
  const meetings: Meeting<T>[] = [], reached = people.map(() => false);
  let shut = 0;
  for (const { place, ends } of places) {
    // the end the router would take: the least cost, not the least minutes
    const nodes = people.map(({ reach, min }) => ends.reduce((a, b) => (min[b] < Infinity && (a < 0 || reach.cost[b] < reach.cost[a]) ? b : a), -1));
    nodes.forEach((v, i) => (reached[i] ||= v >= 0));
    if (nodes.includes(-1)) continue;
    const mins = nodes.map((v, i) => people[i].min[v]), longest = Math.max(...mins);
    if (!open(place, longest)) shut++;
    else meetings.push({ place, walks: nodes.map((node, i) => ({ minutes: whole(mins[i]), meters: people[i].reach.meters[node], node })), longest: whole(longest), total: mins.reduce((a, b) => a + b, 0) });
  }
  meetings.sort((a, b) => a.longest - b.longest || a.total - b.total);
  return { meetings, shut, stuck: reached.flatMap((r, i) => (r ? [] : [i])) };
}

/** The first of each `key`: five "Open Area" on one floor are one place to meet. */
export function firstOfEach<T>(meetings: Meeting<T>[], key: (place: T) => string): Meeting<T>[] {
  const seen = new Set<string>();
  return meetings.filter(({ place }) => !seen.has(key(place)) && !!seen.add(key(place)));
}
