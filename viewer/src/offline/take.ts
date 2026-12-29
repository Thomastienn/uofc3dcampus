import type { UIState } from "../ui/store";

/** Nothing a reload would lose: no panel, card, route, Explore or typed text (ui/back.ts counts them as layers), no location, map mode or download on. */
export const idle = (layers: number | undefined, { gps, mapMode, year, offline }: Pick<UIState, "gps" | "mapMode" | "year" | "offline">) =>
  !layers && !gps.on && mapMode === "none" && year === null && offline.progress === null;

/** What a page is doing when a newer build is saved and ready. */
export interface Now {
  hidden: boolean;
  /** Nothing is open or running that a reload would lose. */
  idle: boolean;
  /** Since the page last came on screen: used at all, and how long ago that was in ms. */
  touched: boolean;
  shown: number;
  /** It has been on screen since it opened, so its address still opens the same thing. */
  opened: boolean;
}

/** The address without what a link opened, for a page where it has been closed since: a reload would open it again. */
export function closed(href: string) {
  const u = new URL(href);
  for (const k of ["b", "floor", "place", "from", "to", "loop", "meet", "numbers"]) u.searchParams.delete(k);
  return u.href;
}

/** May the page reload into the new build by itself? Unseen, or before the person has started: never under their hands. */
export const mayTake = ({ hidden, idle, touched, shown, opened }: Now) =>
  hidden ? idle || (opened && !touched) : !touched && shown < 15_000 && (idle || opened);
