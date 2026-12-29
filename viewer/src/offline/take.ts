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
