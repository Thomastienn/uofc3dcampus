// The parts of the overlay the first screen does without (parts.ts lists them), each in a chunk of its own: fetched as one is first drawn, or in the
// background before that, so that a tap finds it there. Not React.lazy: React holds what a Suspense waited for back by up to 300 ms, which a tap feels.
import { createContext, createElement, useContext, useEffect, useReducer, useRef, useSyncExternalStore, type ComponentType, type ReactNode } from "react";

/** How long a failed fetch stands (ms). React draws a part that failed once more at once, which must not ask the network again; the next tap does. */
const STANDS = 1000;

interface Fetched {
  /** Asked for once, whoever asks; rejects when it does not come. */
  fetch(): Promise<unknown>;
  /** It is in, or failed to come: drawing it now does not wait. */
  settled(): boolean;
}
export type Later<P> = ComponentType<P> & Fetched;
/** When a part is fetched in the background: as the loading screen lifts, for the likeliest first taps; once the campus is in; or not at all. */
type Ahead = "lift" | "ready" | "never";

const ahead: { fetch: Fetched["fetch"]; when: Ahead }[] = [];
/** What is drawn in a part's place until it is in (Apart.tsx). */
export const Meanwhile = createContext<ReactNode>(null);
const useAgain = () => useReducer((n: number) => n + 1, 0)[1];

/** A component whose code comes later. Drawn before that, it is its Meanwhile; if it does not come, it throws: draw it under an Apart or a PanelGuard. */
export function later<P extends object>(load: () => Promise<ComponentType<P>>, when: Ahead = "ready"): Later<P> {
  let In: ComponentType<P> | null = null, asked: Promise<unknown> | null = null, failed: { why: unknown } | null = null;
  const fetch = () => (asked ??= load().then((c) => (In = c), (why) => {
    failed = { why };
    setTimeout(() => (asked = failed = null), STANDS);
    throw why;
  }));
  ahead.push({ fetch, when });
  function Later(props: P) {
    const meanwhile = useContext(Meanwhile), again = useAgain();
    useEffect(() => { if (!In) fetch().then(again, again); }, []);
    if (In) return createElement(In, props);
    if (failed) throw failed.why;
    return meanwhile;
  }
  return Object.assign(Later, { fetch, settled: () => !!(In || failed) });
}

/** Whether `part` can be drawn without a wait (anything not made by later() can); fetches it, and draws the caller again once it is. */
export function useSettled(part: unknown): boolean {
  const again = useAgain(), it = part && (part as Partial<Fetched>).fetch ? (part as Fetched) : null;
  const was = useRef<Fetched | null>(null); // one that failed stays settled while it is what is drawn: its guard says so
  if (it?.settled()) was.current = it;
  const settled = !it || was.current === it;
  useEffect(() => { if (!settled) it!.fetch().then(again, again); }, [it, settled]);
  return settled;
}

// Safari has no requestIdleCallback
const idle = () => new Promise<unknown>((done) => ("requestIdleCallback" in globalThis ? requestIdleCallback(done, { timeout: 500 }) : setTimeout(done, 100)));
/** The parts for `when`, one at a time while the page has nothing else to do. One that fails is left for the tap that needs it. */
export async function fetchAhead(when: Ahead, wait = idle) {
  for (const { fetch } of ahead.filter((p) => p.when === when)) {
    await wait();
    await fetch().catch(() => {});
  }
  if (when !== "ready") return;
  warm = true;
  for (const f of cold) f();
}
let warm = false;
const cold = new Set<() => void>();
/** All of it is fetched: what nobody asked for yet can get ready too. */
export const useWarm = () => useSyncExternalStore((f) => (cold.add(f), () => void cold.delete(f)), () => warm);
