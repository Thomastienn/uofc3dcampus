// ?dev: friends to try Meet in the middle with, alone at a desk. Each is a phone of its own to the meeting's room (route/meet/room/): they walk
// real ways to the place at walking pace, with the error a phone's position has, join late, lock their phone, lose the line, arrive and
// leave. The user walks too, by faked fixes. Its own chunk, loaded by the button in DevPanel.tsx.
import { SPOT } from "../camera/placeText.ts";
import { fakeFix } from "../map/location/gps.ts";
import { meet } from "../route/meet/live.ts";
import { myName, secret } from "../route/meet/share.ts";
import type { News, Say } from "../route/meet/room/talk.ts";
import { merge, navigator, type Place } from "../route/nav.ts";
import { navGraph } from "../route/graphs.ts";
import { BEST } from "../route/prefs.ts";
import { ui } from "../ui/store.ts";

/** m/s; and s between two positions, as the app's own beacon. */
const PACE = 1.35, EVERY = 3;
/** How far off a phone is, m: outside, and inside. */
const OFF = [4, 12];

/** Seconds of the walk's own time. at: a building's corridor they start in. away: off campus until then. locked: the phone is, from and till.
 *  drops: loses the line this often. stays: at the place this long, then stops sharing. */
interface Part { name: string; at: string; joins: number; away?: number; locked?: [number, number]; drops?: number; stays?: number }
export const CAST: Part[] = [
  { name: "Sam", at: "TFDL", joins: 4, stays: 60 },
  { name: "Priya", at: "KNA", joins: 25, locked: [70, 190] },
  { name: "", at: "EDC", joins: 45, away: 75, drops: 30 },
];

type Find = ReturnType<typeof navigator>;
/** Someone on their way over the graph. */
export function walker(find: Find, from: Place, random = Math.random) {
  let way: { x: number; z: number; floorId: string }[] = [from], leg = 0, gone = 0, goal = "", found = false;
  const err = [0, 0];
  const gauss = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
  const here = (): Place => {
    const a = way[leg], b = way[leg + 1] ?? a, d = Math.hypot(b.x - a.x, b.z - a.z), t = d ? Math.min(1, gone / d) : 1;
    return { id: "", x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, floorId: a.floorId };
  };
  return {
    here,
    get there() { return found && leg >= way.length - 1; },
    /** The room's place, as its text says it. */
    go(pick: string | null) {
      const at = pick && SPOT.exec(pick);
      if (!at || pick === goal) return;
      goal = pick;
      const from = here(), r = find(from, { id: "", x: +at[1], z: +at[2], floorId: at[3] ?? "outdoor" }, BEST);
      found = !!r;
      if (r) (way = [from, ...r.nodes.map((n) => ({ x: n.point[0], z: n.point[1], floorId: n.floorId }))]), (leg = 0), (gone = 0);
    },
    step(s: number) {
      gone += s * PACE;
      for (; leg < way.length - 1; leg++) {
        const d = Math.hypot(way[leg + 1].x - way[leg].x, way[leg + 1].z - way[leg].z);
        if (gone < d) break;
        gone -= d;
      }
      // an error drifts, it does not jump about: 10 s from one to another
      const k = Math.exp(-s / 10), off = OFF[+(here().floorId !== "outdoor")];
      for (const i of [0, 1]) err[i] = err[i] * k + gauss() * off * Math.sqrt(1 - k * k);
    },
    /** Where their phone says they are. */
    seen: () => { const h = here(); return { x: h.x + err[0], z: h.z + err[1], floor: h.floorId === "outdoor" ? null : h.floorId }; },
  };
}

function friend(id: string, p: Part, find: Find, from: Place) {
  const w = walker(find, from), key = secret();
  let ws: WebSocket | null = null, news: News | null = null, last = -Infinity, dropped = 0, there = Infinity, left = false;
  const pos = (t: number) => (t < (p.away ?? 0) ? null : { ...w.seen(), still: false }), say = (m: Say) => ws?.readyState === 1 && ws.send(JSON.stringify(m));
  function dial(t: number) {
    const s = (ws = new WebSocket(`${location.origin.replace(/^http/, "ws")}/api/meet/${id}`));
    s.onopen = () => say({ t: "in", key, name: p.name, pos: pos(t) });
    s.onmessage = ({ data }) => { if (data !== "pong") news = JSON.parse(data as string) as News; };
    s.onclose = () => { if (ws === s) ws = null; };
  }
  const leave = () => ((left = true), say({ t: "out", key }), setTimeout(hang, 500));
  const hang = () => { const s = ws; (ws = null), s?.close(); };
  return {
    step(t: number, s: number) {
      if (left || t < p.joins) return;
      if (news) w.go(news.pick);
      if (t >= (p.away ?? 0)) w.step(s);
      if (w.there) there = Math.min(there, t);
      if (p.locked && t >= p.locked[0] && t < p.locked[1]) return hang();
      if (p.drops && Math.floor(t / p.drops) > dropped) return (dropped = Math.floor(t / p.drops)), hang();
      if (!ws) return dial(t);
      if (t - there > (p.stays ?? Infinity)) return leave();
      if (t - last >= EVERY) (last = t), say({ t: "at", pos: pos(t) });
    },
    leave,
    truth: () => ({ name: p.name, ...w.here(), there: w.there }),
  };
}

let running: { stop(): void; truth(): unknown } | null = null;
export const friends = {
  get on() { return !!running; },
  /** For a test: where everyone really is. */
  truth: () => running?.truth(),
  /** rate: how many times faster than people walk. Always in a new meeting: made-up people have no place in one with real people in it. */
  async start(rate = 3) {
    friends.stop();
    const nav = merge(await Promise.all([...ui.get().buildings.map((b) => b.id), "campus"].map((b) => navGraph(b).catch(() => ({ nodes: [], edges: [] }))))), find = navigator(nav);
    const inside = (b: string): Place => {
      const all = nav.nodes.filter((n) => n.kind === "corridor" && n.floorId.startsWith(`${b}/`)), n = all[Math.floor(all.length / 2)];
      return { id: n.id, floorId: n.floorId, x: n.point[0], z: n.point[1] };
    };
    const me = walker(find, inside("MS")), fix = () => { const { x, z } = me.seen(); fakeFix(x, z, null, me.here().floorId === "outdoor" ? 5 : 15); };
    fix();
    meet.start(), meet.close(); // out of the one the user is in, also one kept from before a reload
    meet.start(), meet.share(myName());
    const { id } = meet.get(), all = CAST.map((p) => friend(id, p, find, inside(p.at)));
    let t = 0;
    const timer = setInterval(() => {
      if (meet.get().id !== id) return friends.stop();
      t += rate;
      for (const f of all) f.step(t, rate);
      me.go(meet.get().news?.pick ?? null);
      me.step(rate);
      fix();
    }, 1000);
    running = { stop: () => (clearInterval(timer), all.forEach((f) => f.leave())), truth: () => ({ t, me: { ...me.here(), there: me.there }, all: all.map((f) => f.truth()) }) };
  },
  stop() {
    running?.stop();
    running = null;
  },
};
