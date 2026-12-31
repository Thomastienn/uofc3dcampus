// The floors kept ready round the one walked: loaded and built before they are reached, and drawn beside it where links join them.
import type { Built, BuiltFloor } from "../../campus/scene";
import type { join, Opened } from "../indoor/floor";
import type { Parts, interiors } from "./interiors";
import { paced, type Pace, type Steps } from "../../paced.ts";

type Rooms = Pick<ReturnType<typeof interiors>, "load" | "open">;
/** `ready` settles once built, `opened` is the same then. */
export interface Near { b: Built; f: BuiltFloor; pace: Pace; ready?: Promise<Opened>; opened?: Opened; joins?: typeof join }

/** `before(code)`: done while the building's model still stands. `changed(drawn)`: another floor is ready, or (`drawn`) other floors are drawn.
 * `rise(f)`: a floor's height in the world, `raise(f, by)`: draw it that much higher than it is. */
export function around({ load, open }: Rooms, before: (code: string) => Steps<void>, rise: (f: BuiltFloor) => number, raise: (f: BuiltFloor, by: number) => void, changed: (drawn: boolean) => void) {
  const kept = new Map<string, Near>(), lost = new Set<string>();
  /** Taken to be walked and not built yet: whoever asks for one again waits for the same, as a second copy would undo it when let go. */
  const taken = new Map<string, Near>();
  let walked: Opened | null = null, busy = false;
  /** The floors above and below drawn too, as a stair to them is near: how much higher than the one walked each is drawn. */
  let climbs: ReadonlyMap<string, number> = new Map();
  /** The floors that links join to the one walked, one after another, and the open ways between them. */
  const linked = new Set<Near>();
  let links: ReturnType<typeof join>[] = [];
  const seen = (n: Near) => linked.has(n) || !!n.opened && climbs.has(n.f.id);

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
  function free(n: Near) {
    n.pace.gone = true; // still being built: it stops there
    raise(n.f, 0);
    if (n.opened) n.opened.dispose();
    else n.ready?.then((o) => o.dispose(), () => {});
  }
  /** Draw the floors that open ways lead to from the one walked, all ways between them open, and those over and under it at a stair. */
  function arrange() {
    links.forEach((l) => l.dispose());
    links = [];
    linked.clear();
    const built = [...kept.values()].flatMap((n) => (n.opened ? [{ n, o: n.opened }] : [])), drawn = walked ? [walked] : [];
    for (const at of drawn) for (const { n, o } of built) {
      const link = o !== at && !climbs.has(n.f.id) && n.joins?.(at, o);
      if (!link || !link.count) continue;
      links.push(link);
      if (!linked.has(n)) linked.add(n), drawn.push(o);
    }
    const level = drawn.map((o) => o.f.id); // the walked one and those links join to it
    const all = [...level, ...built.filter(({ n }) => climbs.has(n.f.id)).map(({ n }) => n.f.id)];
    for (const { n, o } of built) {
      const up = climbs.get(n.f.id);
      raise(n.f, 0); // `rise` counts what it was raised by
      if (walked && up != null) raise(n.f, up - (rise(n.f) - rise(walked.f)));
      o.among(new Set(up == null ? all : level), up == null);
      o.show(!!walked && seen(n));
    }
    walked?.among(new Set(all), true);
  }
  /** One at a time, nearest first: each takes a while of the main thread. */
  function pump() {
    const n = !busy && [...kept.values()].find((k) => !k.ready);
    if (!n) return;
    busy = true;
    start(n).then(() => {
      if (kept.get(n.f.id) !== n) return; // let go of or walked meanwhile
      arrange();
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
      if (drawn) arrange();
      if (drawn || more) changed(drawn);
      pump();
    },
    /** Hand a floor over to be walked, on its way if it is not built yet. */
    take(b: Built, f: BuiltFloor) {
      const n = kept.get(f.id) ?? taken.get(f.id) ?? { b, f, pace: {} };
      n.pace.hurry = true;
      if (!n.opened) taken.set(f.id, n);
      kept.delete(f.id);
      void start(n).catch(() => {}).then(() => taken.delete(f.id)); // its caller waits for `ready` too
      return n;
    },
    put(n: Near) {
      n.pace.hurry = false;
      kept.set(n.f.id, n);
    },
    /** `o` is walked from now on (null: outdoors), and the others stand beside it, or over and under it by its stairs. */
    walk(o: Opened | null, stairs: ReadonlyMap<string, number> = new Map()) {
      walked = o;
      climbs = stairs;
      if (o) kept.delete(o.f.id), raise(o.f, 0);
      arrange();
      o?.show(true);
    },
    /** Draw these floors over and under the one walked, and no others. */
    climbs(stairs: ReadonlyMap<string, number>) {
      const was = [...kept.values()].filter(seen).length, moved = [...kept.values()].filter((n) => climbs.get(n.f.id) !== stairs.get(n.f.id));
      if (!moved.length && climbs.size === stairs.size) return;
      climbs = stairs;
      arrange();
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
