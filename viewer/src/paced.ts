// Long work cut into short turns of the main thread, so the walk goes on meanwhile: the building of a floor (indoor/floor.ts) yields between its steps.

/** Work that may pause at each `yield`. */
export type Steps<T> = Generator<void, T, void>;
/** How it is wanted. `hurry`: someone waits for it. `gone`: nobody does any more: it stops at its next pause. */
export interface Pace { hurry?: boolean; gone?: boolean }

const TURN = 5, HURRY = 12, LONG = 100; // ms: a frame of the walk takes about 5 of its 16

/** The same work in one go. */
export function atOnce<T>(steps: Steps<T>): T {
  for (;;) {
    const s = steps.next();
    if (s.done) return s.value;
  }
}

/** Thrown out of paced() once the work is let go of. */
export class LetGo extends Error {}

const { port1, port2 } = new MessageChannel(), waiting: (() => void)[] = [];
port1.onmessage = () => waiting.shift()?.();
(port1 as { unref?(): void }).unref?.(); // node: do not keep a test open
/** After the frame that is due, if one is. */
const soon = () => new Promise<void>((go) => (waiting.push(go), port2.postMessage(0)));

/** The next turn, and until when it lasts. In a hurry it takes as long as the pause since `left`: at start-up a frame can take 200 ms,
 *  and 12 ms after each would keep the walker waiting for seconds. In no hurry: what a frame leaves over, or 40 ms from now on a device whose frames leave nothing. */
async function turn({ hurry }: Pace, left: number) {
  if (!hurry && typeof requestIdleCallback === "function") {
    const spare = await new Promise<number>((go) => requestIdleCallback((d) => go(d.didTimeout ? TURN : d.timeRemaining() - 1), { timeout: 40 }));
    return performance.now() + Math.min(TURN, spare);
  }
  await soon();
  const now = performance.now();
  return now + (hurry ? Math.max(HURRY, Math.min(LONG, now - left)) : TURN);
}

/** Do `steps` in turns. `name`: what the turns are called in a profile (scripts/walk-bench.mjs adds them up). */
export async function paced<T>(steps: Steps<T>, pace: Pace, name: string): Promise<T> {
  for (let left = performance.now(); ; left = performance.now()) {
    const until = await turn(pace, left), start = performance.now();
    if (pace.gone) {
      steps.return(undefined as T);
      throw new LetGo(name);
    }
    let s;
    do s = steps.next(); while (!s.done && performance.now() < until);
    performance.measure(name, { start });
    if (s.done) return s.value;
  }
}
