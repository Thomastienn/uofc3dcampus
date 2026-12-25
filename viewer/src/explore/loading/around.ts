// The floors kept ready round the one walked: loaded and built before they are reached, and drawn beside it where a link joins them.
import type { Built, BuiltFloor } from "../../campus/scene";
import type { join, Opened } from "../indoor/floor";
import type { Parts, interiors } from "./interiors";
import { paced, type Pace, type Steps } from "../../paced.ts";

type Rooms = Pick<ReturnType<typeof interiors>, "load" | "open">;
/** `ready` settles once built, `opened` is the same then. `link`: what joins it to the floor walked. Hidden without one. */
export interface Near { b: Built; f: BuiltFloor; pace: Pace; ready?: Promise<Opened>; opened?: Opened; joins?: typeof join; link?: ReturnType<typeof join> }

/** `before(code)`: done while the building's model still stands. `changed(drawn)`: another floor is ready, or (`drawn`) other floors are drawn.
 * `rise(f)`: a floor's height in the world, `raise(f, by)`: draw it that much higher than it is. */
export function around({ load, open }: Rooms, before: (code: string) => Steps<void>, rise: (f: BuiltFloor) => number, raise: (f: BuiltFloor, by: number) => void, changed: (drawn: boolean) => void) {
  const kept = new Map<string, Near>(), lost = new Set<string>();
  /** Taken to be walked and not built yet: whoever asks for one again waits for the same, as a second copy would undo it when let go. */
  const taken = new Map<string, Near>();
  let walked: Opened | null = null, busy = false;
  /** The floors above and below drawn too, as a stair to them is near: how much higher than the one walked each is drawn. */
  let climbs: ReadonlyMap<string, number> = new Map();
  const seen = (n: Near) => !!n.link || !!n.opened && climbs.has(n.f.id);

  /** Load and build it, or what is under way. */
  function start(n: Near) {
    return n.ready ??= load(n.b, n.f).then(async (parts: Parts) => {
      await paced(before(n.b.id), n.pace, `doors ${n.b.id}`);
      n.joins = parts[0].join;
      n.opened = await open(n.b, n.f, parts, n.pace);
      n.opened.show(false);
      return n.opened;
    });
  }
  function part(n: Near) {
    n.link?.dispose();
    delete n.link;
  }
  function free(n: Near) {
    part(n);
    n.pace.gone = true; // still being built: it stops there
    raise(n.f, 0);
    if (n.opened) n.opened.dispose();
    else n.ready?.then((o) => o.dispose(), () => {});
  }
  /** Draw it beside the floor walked where a link between them is open, and over or under it at a stair. */
  function place(n: Near) {
    if (!n.opened) return;
    part(n);
    raise(n.f, 0);
    const up = climbs.get(n.f.id);
    n.opened.among(new Set(walked ? [walked.f.id] : []), up == null);
    if (walked && up != null) {
      raise(n.f, up - (rise(n.f) - rise(walked.f)));
      return n.opened.show(true);
    }
    const link = walked && n.joins?.(walked, n.opened);
    if (link?.count) n.link = link;
    n.opened.show(!!n.link);
  }
  /** Tell the floor walked which others of its building are drawn. */
  const tell = () => walked?.among(new Set([...kept.values()].filter((n) => n.opened && climbs.has(n.f.id)).map((n) => n.f.id)), true);
  /** One at a time, nearest first: each takes a while of the main thread. */
  function pump() {
    const n = !busy && [...kept.values()].find((k) => !k.ready);
    if (!n) return;
    busy = true;
    start(n).then(() => {
      if (kept.get(n.f.id) !== n) return; // let go of or walked meanwhile
      place(n);
      tell();
      changed(seen(n));
    }, (e) => {
      if (n.pace.gone) return;
      console.error("Could not load ahead", n.f.id, e);
      if (kept.get(n.f.id) === n) kept.delete(n.f.id), lost.add(n.f.id); // its door tries again
    }).finally(() => { busy = false; pump(); });
  }

  return {
    /** Keep these floors ready, nearest first, and let go of the others. */
    want(list: { b: Built; f: BuiltFloor }[]) {
      let drawn = false;
      for (const [id, n] of kept) if (!list.some(({ f }) => f.id === id)) kept.delete(id), drawn ||= seen(n), free(n);
      for (const id of lost) if (!list.some(({ f }) => f.id === id)) lost.delete(id);
      const had = new Map(kept);
      kept.clear();
      let more = false;
      for (const { b, f } of list) if (!lost.has(f.id) && !taken.has(f.id)) more ||= !had.has(f.id), kept.set(f.id, had.get(f.id) ?? { b, f, pace: {} });
      if (drawn) tell();
      if (drawn || more) changed(drawn);
      pump();
    },
    /** Hand a floor over to be walked, on its way if it is not built yet. */
    take(b: Built, f: BuiltFloor) {
      const n = kept.get(f.id) ?? taken.get(f.id) ?? { b, f, pace: {} };
      n.pace.hurry = true;
      if (!n.opened) taken.set(f.id, n);
      kept.delete(f.id);
      part(n);
      void start(n).catch(() => {}).then(() => taken.delete(f.id)); // its caller waits for `ready` too
      return n;
    },
    put(n: Near) {
      n.pace.hurry = false;
      kept.set(n.f.id, n);
    },
    /** `o` is walked from now on (null: outdoors), and the others stand beside it, or over and under it by its stairs. */
    walk(o: Opened | null, stairs: ReadonlyMap<string, number> = new Map()) {
      kept.forEach(part);
      walked = o;
      climbs = stairs;
      if (o) kept.delete(o.f.id), raise(o.f, 0);
      kept.forEach(place);
      tell();
      o?.show(true);
    },
    /** Draw these floors over and under the one walked, and no others. */
    climbs(stairs: ReadonlyMap<string, number>) {
      const was = [...kept.values()].filter(seen).length, moved = [...kept.values()].filter((n) => climbs.get(n.f.id) !== stairs.get(n.f.id));
      if (!moved.length && climbs.size === stairs.size) return;
      climbs = stairs;
      moved.forEach(place);
      tell();
      if (was || moved.some(seen)) changed(true);
    },
    has: (id: string) => kept.has(id),
    /** That floor, once it is built. */
    built: (id: string) => kept.get(id)?.opened,
    get drawn() { return [...kept.values()].flatMap((n) => n.opened && seen(n) ? [n.opened] : []); },
    get codes() { return [...new Set([...kept.values()].map((n) => n.b.id))]; },
    dispose() {
      kept.forEach(free);
      kept.clear();
      for (const n of taken.values()) n.pace.gone = true;
    },
  };
}
