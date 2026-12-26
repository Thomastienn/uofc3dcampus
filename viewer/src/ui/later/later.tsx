// The parts of the overlay the first screen does without (parts.ts lists them), each in a chunk of its own: fetched as one is first drawn, or in the
// background once the campus is in, so that a tap finds it there.
import { use, useEffect, useReducer, useRef, useSyncExternalStore, type ComponentType } from "react";

/** How long a failed fetch stands (ms). React draws a part that failed once more at once, which must not ask the network again; the next tap does. */
const STANDS = 1000;

interface Fetched {
  /** Asked for once, whoever asks; rejects when it does not come. */
  fetch(): Promise<unknown>;
  /** It is in, or failed to come: drawing it now does not wait. */
  settled(): boolean;
}
export type Later<P> = ComponentType<P> & Fetched;

const rest: Fetched["fetch"][] = [];

/** A component whose code comes later. `ahead`: in the background too, not only when drawn. Draw it under an Apart or a Suspense with a guard. */
export function later<P extends object>(load: () => Promise<ComponentType<P>>, ahead = true): Later<P> {
  let In: ComponentType<P> | null = null, asked: Promise<ComponentType<P>> | null = null, failed = false;
  const fetch = () => (asked ??= load().then((c) => (In = c), (e) => {
    failed = true;
    setTimeout(() => ((asked = null), (failed = false)), STANDS);
    throw e;
  }));
  if (ahead) rest.push(fetch);
  function Later(props: P) {
    const Part = In ?? use(fetch()); // once in, drawn at once: no frame of a fallback, as React.lazy has
    return <Part {...props} />;
  }
  return Object.assign(Later, { fetch, settled: () => !!In || failed });
}

/** Whether `part` can be drawn without a wait (anything not made by later() can); fetches it, and draws the caller again once it is. */
export function useSettled(part: unknown): boolean {
  const [, again] = useReducer((n: number) => n + 1, 0), it = part && (part as Partial<Fetched>).fetch ? (part as Fetched) : null;
  const was = useRef<Fetched | null>(null); // one that failed stays settled while it is what is drawn: its guard says so
  if (it?.settled()) was.current = it;
  const settled = !it || was.current === it;
  useEffect(() => { if (!settled) it!.fetch().then(again, again); }, [it, settled]);
  return settled;
}

const idle = () => new Promise<unknown>((done) => ("requestIdleCallback" in globalThis ? requestIdleCallback(done, { timeout: 2000 }) : setTimeout(done, 100))); // Safari has none
/** Every part, one at a time while the page has nothing else to do. One that fails is left for the tap that needs it. */
export async function fetchRest(wait = idle) {
  for (const fetch of rest) {
    await wait();
    await fetch().catch(() => {});
  }
  warm = true;
  for (const f of cold) f();
}
let warm = false;
const cold = new Set<() => void>();
/** fetchRest() is through: what nobody asked for yet can get ready too. */
export const useWarm = () => useSyncExternalStore((f) => (cold.add(f), () => void cold.delete(f)), () => warm);
