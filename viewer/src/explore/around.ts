// The floors kept ready round the one walked: loaded and built before they are reached, and drawn beside it where a link joins them.
import type { Built, BuiltFloor } from "../campus/scene";
import type { join, Opened } from "./indoor/floor";
import type { Parts, interiors } from "./interiors";
import { paced, type Pace, type Steps } from "../paced";

type Rooms = Pick<ReturnType<typeof interiors>, "load" | "open">;
/** `ready` settles once built, `opened` is the same then. `link`: what joins it to the floor walked. Hidden without one. */
export interface Near { b: Built; f: BuiltFloor; pace: Pace; ready?: Promise<Opened>; opened?: Opened; joins?: typeof join; link?: ReturnType<typeof join> }

/** `before(code)`: done while the building's model still stands. `changed(drawn)`: another floor is ready, or (`drawn`) other floors are drawn.
 * `rise(f)`: a floor's height in the world. */
export function around({ load, open }: Rooms, before: (code: string) => Steps<void>, rise: (f: BuiltFloor) => number, changed: (drawn: boolean) => void) {
  const kept = new Map<string, Near>(), lost = new Set<string>();
  let walked: Opened | null = null, busy = false, taken: Near | null = null;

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
    if (n.opened) n.opened.dispose();
    else n.ready?.then((o) => o.dispose(), () => {});
  }
  /** Draw it beside the floor walked where a link between them can be walked straight through. */
  function place(n: Near) {
    if (!n.opened) return;
    part(n);
    const link = walked && n.joins?.(walked, n.opened, rise(n.f) - rise(walked.f));
    if (link?.count) (n.link = link).walk(walked!);
    else link?.dispose();
    n.opened.show(!!n.link);
  }
  /** One at a time, nearest first: each takes a while of the main thread. */
  function pump() {
    const n = !busy && [...kept.values()].find((k) => !k.ready);
    if (!n) return;
    busy = true;
    start(n).then(() => {
      if (kept.get(n.f.id) !== n) return; // let go of or walked meanwhile
      place(n);
      changed(!!n.link);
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
      for (const [id, n] of kept) if (!list.some(({ f }) => f.id === id)) kept.delete(id), drawn ||= !!n.link, free(n);
      for (const id of lost) if (!list.some(({ f }) => f.id === id)) lost.delete(id);
      const had = new Map(kept);
      kept.clear();
      let more = false;
      for (const { b, f } of list) if (!lost.has(f.id)) more ||= !had.has(f.id), kept.set(f.id, had.get(f.id) ?? { b, f, pace: {} });
      if (drawn || more) changed(drawn);
      pump();
    },
    /** Hand a floor over to be walked, on its way if it is not built yet. */
    take(b: Built, f: BuiltFloor) {
      const n = kept.get(f.id) ?? { b, f, pace: {} };
      n.pace.hurry = true;
      taken = n;
      kept.delete(f.id);
      part(n);
      void start(n).catch(() => {}); // its caller waits for `ready` too
      return n;
    },
    put(n: Near) {
      n.pace.hurry = false;
      kept.set(n.f.id, n);
    },
    /** `o` is walked from now on (null: outdoors), and the others stand beside it. */
    walk(o: Opened | null) {
      kept.forEach(part);
      walked = o;
      kept.forEach(place);
      o?.show(true);
    },
    has: (id: string) => kept.has(id),
    /** Whether the way through a door to this floor is open and drawn. */
    through: (id: string, d: Parameters<ReturnType<typeof join>["through"]>[0]) => !!kept.get(id)?.link?.through(d),
    get drawn() { return [...kept.values()].flatMap((n) => n.link && n.opened ? [n.opened] : []); },
    get codes() { return [...new Set([...kept.values()].map((n) => n.b.id))]; },
    dispose() {
      kept.forEach(free);
      kept.clear();
      if (taken && !taken.opened) taken.pace.gone = true;
    },
  };
}
