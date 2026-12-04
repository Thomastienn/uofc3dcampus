// How busy Calgary's roads are at a time of day, 0..1 of the weekday PM peak: traffic.ts and buses.ts (via busRush) scale their movers by it.
// Pure (no three.js).

/** Share of the PM peak at each hour on the hour (local time), eased linearly between. Weekdays: the AM peak 7:00 to 9:00,
 *  a softer midday, the PM peak 15:30 to 18:00 the biggest, an evening taper and a night low of a tenth. Weekends: flatter and
 *  lower, a midday hump. Shaped on typical urban count profiles (City of Calgary traffic counts peak in the afternoon). */
const WEEKDAY = [0.13, 0.1, 0.1, 0.1, 0.12, 0.25, 0.55, 0.85, 0.85, 0.62, 0.52, 0.55, 0.6, 0.57, 0.62, 0.78, 1, 1, 0.82, 0.55, 0.42, 0.32, 0.22, 0.16];
const WEEKEND = [0.16, 0.12, 0.1, 0.1, 0.1, 0.1, 0.13, 0.18, 0.27, 0.38, 0.48, 0.56, 0.6, 0.6, 0.58, 0.55, 0.52, 0.48, 0.42, 0.36, 0.3, 0.25, 0.21, 0.18];

// shortcut: statutory holidays and the university's term breaks count as normal days; a holiday list would fix that
export function rush(date: Date) {
  const h = date.getHours() + date.getMinutes() / 60, day = date.getDay(), t = day === 0 || day === 6 ? WEEKEND : WEEKDAY;
  const i = Math.floor(h), f = h - i;
  return t[i] + (t[(i + 1) % 24] - t[i]) * f;
}

/** Buses run to a timetable, not with car traffic: during service hours (5:00 to 1:00) at least 0.6 of the peak fleet runs
 *  (Calgary Transit off-peak runs roughly half to two thirds of peak service); overnight they follow rush. */
export function busRush(date: Date) {
  const h = date.getHours(), r = rush(date);
  return h >= 5 || h < 1 ? Math.max(r, 0.6) : r;
}
