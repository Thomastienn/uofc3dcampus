// Finds where the people of a meeting meet, and again as they walk: one search per person over the walking graph (reach/search.ts), so every
// way is priced and timed as a route is. Someone who has walked a little is searched for again, the others' walks are kept.
import { closedOnArrival, openAt, routeClock } from "../../campus/facts/hours/spotHours.ts";
import { placeText } from "../../camera/placeText.ts";
import { routeWeather } from "../../life/hooks.ts";
import { paced } from "../../paced.ts";
import { actions, spotKey, spotName, ui, type BuildingRef, type Spot } from "../../ui/store.ts";
import type { navigator, Place } from "../nav.ts";
import { fastestOutdoor } from "../prefs.ts";
import { OFF_GRAPH, reachMinutes, reachSteps, wayTo } from "../reach/search.ts";
import { fairest, firstOfEach, type Meeting, type Person } from "./fairest.ts";
import { meet } from "./live.ts";
import { findPick, nameOf } from "./share.ts";
import { KINDS, type At } from "./room/talk.ts";

/** m a person walks before their walks are searched for again, ms at least between two such searches, and ms after which hours may have changed them. */
const MOVED = 25, SOON = 8000, OLD = 300_000;
/** m from the place that count as there: about what a position indoors is off. And m that count as gone again: one who sits still wanders by more. */
const THERE = 25, GONE = 60;

/** person: null when no mapped walkway is near them. */
interface Walker { pos: At; when: number; asks: string; person: Person | null }

/** endsOf: where a walk to or from a spot may end (walks.ts). */
export function middle(finder: () => Promise<ReturnType<typeof navigator>>, endsOf: (s: Spot | BuildingRef) => Promise<{ at: Place }[]>) {
  const walkers = new Map<number, Walker>();
  /** What the walks hang on besides where people are, and the answer besides the walks. */
  const asks = () => { const s = ui.get(); return JSON.stringify([s.prefs, s.pace, s.icy, s.outdoorMode, s.leaveAt, s.buildings.length]); };
  let done = "", seen: unknown = null, sources: unknown[] = [], running = false, again = false, searching = false;
  const now = () => { const s = ui.get(); return [s.facts, s.dining, s.osm]; };
  const wanted = () => {
    const { news } = meet.get();
    return news && JSON.stringify([news.kind, news.pick, news.rev, news.pickRev, news.people.filter((p) => p.pos).map((p) => p.n), asks()]);
  };
  const moved = (w: Walker, pos: At, t: number) =>
    w.pos.floor !== pos.floor || (t - w.when >= SOON && Math.hypot(pos.x - w.pos.x, pos.z - w.pos.z) >= MOVED) || t - w.when > OLD;

  async function once() {
    const { news, you } = { ...meet.get(), you: meet.get().news?.you ?? null }, t = Date.now(), asked = asks();
    if (!news) return;
    const placed = news.people.flatMap((p) => (p.pos ? [{ ...p, pos: p.pos }] : [])), { one, kinds } = KINDS.find((k) => k.id === news.kind)!;
    (done = wanted()!), (seen = news), (sources = now()), (searching = true);
    let who = placed.map((p) => p.n);
    const say = (msg: string, found: Meeting<Spot>[] = [], picked: Meeting<Spot> | null = null, there: number[] = []) => ((searching = false), meet.say({ busy: false, msg, found, picked, who, there }));
    // one alone meets nobody; but the last one on the way still has a place to go to
    const few = () => who.length < (news.pick ? 1 : 2);
    if (few()) return walkers.clear(), say("");
    if (!meet.get().picked) meet.say({ ...meet.get(), busy: true, msg: "" });
    const find = await finder(), { prefs, pace, outdoorMode } = ui.get(), leave = routeClock(), closed = closedOnArrival(leave, pace);
    const slip = outdoorMode === "fastest" ? fastestOutdoor(routeWeather()) : 0;
    /** The graph's node for a place, -1 where no walkway or corridor is near. */
    const nodeAt = (at: Place) => {
      const v = find.at(at), n = v !== undefined && find.nodes[v];
      return n && Math.hypot(n.point[0] - at.x, n.point[1] - at.z) <= OFF_GRAPH ? v! : -1;
    };
    for (const p of placed) {
      const was = walkers.get(p.n);
      if (was && was.asks === asked && !moved(was, p.pos, t)) continue;
      const [end] = await endsOf({ kind: "here", name: "", sub: "", x: p.pos.x, z: p.pos.z, floorId: p.pos.floor ?? undefined }), prices = end && nodeAt(end.at) >= 0 ? find.prices(end.at, prefs) : null;
      // off the walkways for a moment: their last walks still say about how far they are
      const reach = prices && (await paced(reachSteps(prices, closed), { hurry: !was }, "meet"));
      walkers.set(p.n, { pos: p.pos, when: t, asks: asked, person: reach ? { reach, min: reachMinutes(reach, pace, slip) } : was?.asks === asked ? was.person : null });
    }
    for (const n of walkers.keys()) if (!who.includes(n)) walkers.delete(n);
    const off = placed.find((p) => !walkers.get(p.n)!.person);
    who = who.filter((n) => walkers.get(n)!.person); // the others need not wait for someone in the middle of a field
    if (few()) return say(`${off!.n === you ? "You are" : `${nameOf(off!, you)} is`} too far from any mapped walkway.`);
    const spots = actions.ofKind([...kinds]);
    if (!spots.length) return say(`No ${one} is in the map data.`);
    const places = await Promise.all(spots.map(async (place) => ({ place, ends: (await endsOf(place)).map(({ at }) => nodeAt(at)).filter((v) => v >= 0) })));
    // all of them in one building: its hours keep none of them out (spotHours.ts openAt)
    const own = placed.filter((p) => who.includes(p.n)).map((p) => p.pos.floor?.split("/")[0]), inside = own.every((b) => b === own[0]) ? own[0] : undefined;
    // the place all of them go to stays, though its hours may be over by the time the last one is there
    const { meetings, shut, stuck } = fairest(places, who.map((n) => walkers.get(n)!.person!), (p, min) =>
      placeText(p) === news.pick || openAt(p, new Date(leave.getTime() + min * 60_000), inside).state !== "closed");
    const all = who.length > 2 ? "all" : "both";
    const lost = placed.find((p) => p.n === who[stuck[0]]);
    if (lost) return say(`No ${one} can be reached from where ${lost.n === you ? "you are" : `${nameOf(lost, you)} is`} right now: the ways there are locked or closed.`);
    if (!meetings.length) return say(shut ? `No ${one} you can ${all} reach is still open when you get there.` : `No ${one} can be reached by ${all} of you without a card.`);
    // one row for places of a name on a floor; outdoors a bench is told from the next by what it is near
    const found = firstOfEach(meetings, (p) => `${spotName(p)}|${("kind" in p && p.floorId) || ("kind" in p ? p.sub : spotKey(p))}`);
    const picked = news.pick ? findPick(found, news.pick) : undefined;
    // shortcut: each phone remembers this itself, so one that has just joined counts from THERE; keep it in the room if places move for it
    const was = meet.get(), arrived = ({ place, walks }: Meeting<Spot>) => {
      const before = was.picked && spotKey(was.picked.place) === spotKey(place) ? was.there : [];
      return who.filter((n, i) => walks[i].meters < (before.includes(n) ? GONE : THERE));
    };
    // the first phone to answer decides for all (room.ts); nobody who is there already is sent on
    if (news.rev !== news.pickRev && !news.hand && who.length > 1) meet.pick(picked && arrived(picked).length ? news.pick! : placeText(found[0].place), news.rev, false);
    // the same people on their way: the rows keep their order under the user's finger
    const order = new Map(was.who.join() === who.join() ? was.found.map((m, i) => [spotKey(m.place), i]) : []), at = (m: Meeting<Spot>) => order.get(spotKey(m.place)) ?? Infinity;
    const rows = order.size && was.news?.kind === news.kind ? [...found].sort((a, b) => at(a) - at(b) || 0) : found;
    say(news.pick && !picked ? "The others go to a place you have no open way to." : "", rows, picked ?? found[0], arrived(picked ?? found[0]));
  }

  return {
    /** The way of person n to the end of their walk, as the graph has it. */
    way: (n: number, node: number) => { const w = walkers.get(n); return w?.person ? wayTo(w.person.reach, node) : []; },
    /** Search again if anything it hangs on has changed; whether one is under way. */
    check(): boolean {
      const { on, news } = meet.get();
      if (!on) return walkers.clear(), (done = ""), (searching = false);
      if (!news) return false;
      const t = Date.now(), changed = wanted() !== done || now().some((x, i) => x !== sources[i]);
      if (!changed && !news.people.some((p) => p.pos && walkers.has(p.n) && moved(walkers.get(p.n)!, p.pos, t))) return searching;
      if (running) return (again = news !== seen || changed) || searching; // only for something new to it: its own word comes back here too
      running = true;
      void (async () => {
        do { again = false; await once(); } while (again && meet.get().on);
      })().catch((e) => {
        console.error(e);
        searching = false;
        meet.say({ busy: false, msg: "The walks could not be worked out. Check your connection, then open this again.", found: [], picked: null, who: [], there: [] });
      }).finally(() => (running = false));
      return true;
    },
  };
}
