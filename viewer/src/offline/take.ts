import { CARD_KEYS } from "../camera/cardLink.ts";
import type { UIState } from "../ui/store";

/** Nothing a reload would lose: no panel, card, route, Explore or typed text (ui/back.ts counts them as layers), no location, map mode or download on. */
export const idle = (layers: number | undefined, { gps, mapMode, year, offline }: Pick<UIState, "gps" | "mapMode" | "year" | "offline">) =>
  !layers && !gps.on && mapMode === "none" && year === null && offline.progress === null;

/** What a page is doing when a newer build is saved and ready. */
export interface Now {
  /** How long it has been out of sight, in ms: 0 on screen. */
  away: number;
  /** Nothing is open or running that a reload would lose. */
  idle: boolean;
  /** Used at all since it last came on screen. */
  touched: boolean;
  /** It has not come back on screen since it opened, so its address still opens the same thing. */
  opened: boolean;
}

/** Out of sight for this long, a person is not just answering a message. */
export const AWAY = 60_000;
/** The timer set for then ran in time. A late one ran in a page the phone had put to sleep, so the person is coming back to it. */
export const onTime = (away: number) => away < AWAY + 10_000;

/** The address without what a link opened, for a page where it has been closed since: a reload would open it again. */
export function closed(href: string) {
  const u = new URL(href);
  for (const k of ["b", "floor", "place", "from", "to", "loop", "meet", "numbers", "find", "guess", "reach", "min", ...CARD_KEYS]) u.searchParams.delete(k);
  return u.href;
}

/** May the page reload into the new build by itself, unseen? Only after long out of sight: else the person waits for the app twice. */
export const mayTake = ({ away, idle, touched, opened }: Now) => away >= AWAY && (idle || (opened && !touched));

/** May a page just brought back on screen reload into a newer build? After long out of sight that is opening it again: one load, unless the person has begun to use it. */
export const mayReopen = ({ away, idle, touched }: Omit<Now, "opened">) => away >= AWAY && idle && !touched;
