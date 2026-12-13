/** Bar value shown for real progress `real` (0 to 1) after `ms` waiting: early work counts more (ease-out), and time alone
 *  creeps it toward `creep` so a slow first response does not sit at 0%. Never goes back; 1 only when real is 1. */
export function eased(real: number, ms: number, creep = 0.3, tau = 4000) {
  return 1 - (1 - real) ** 2 * (1 - creep * (1 - Math.exp(-ms / tau)));
}

/** Calls `show` with the eased value every `every` ms from now; `set` feeds real progress, `stop` ends the ticks. */
export function fakeProgress(show: (p: number) => void, every = 100) {
  const t0 = performance.now();
  let real = 0;
  const tick = () => show(eased(real, performance.now() - t0));
  const id = setInterval(tick, every);
  tick();
  return { set: (p: number) => void (real = p), stop: () => clearInterval(id) };
}
