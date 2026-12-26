// The university's notices (data: scripts/fetch_notices.py, kept by the Worker's timer in feed.ts): which are in force or still ahead,
// and the words that ask for them in search. Pure.
import type { HoursRow } from "../campus/facts/hours/hours.ts";
import { leftText, whenText } from "../dates/list.ts";
import { words } from "../map/places/match.ts";

/** One notice as its page prints it. from, to: the first and last day its words name, no from when they say only when it ends; place: a data/places.json id, when it is about that place alone. */
export interface Notice { title: string; text: string; from?: string; to: string; place?: string }
/** hours: the whole of Campus Security's current list, its rows by building code. A source's read: the day its notices were read, older after a page that failed. */
export interface NoticesFile {
  formatVersion: 1;
  hours: { updated: string; fetched: string; buildings: Record<string, HoursRow[]> };
  sources: { id: string; name: string; page: string; read: string; notices: Notice[] }[];
}
export type Listed = Notice & { source: string; page: string; read: string };

/** The notices not over by `today`: those on now in the pages' own order (the campus closure leads its page), then the ones ahead, soonest first. place: only those about that place. */
export const listed = (f: NoticesFile | null, today: string, place?: string): Listed[] => {
  const starts = ({ from }: Notice) => (from && from > today ? from : today);
  return (f?.sources ?? []).flatMap((s) => s.notices.map((n) => ({ ...n, source: s.name, page: s.page, read: s.read })))
    .filter((n) => today <= n.to && (!place || n.place === place))
    .sort((a, b) => starts(a).localeCompare(starts(b)));
};

/** "Thu, Dec 24 to Mon, Jan 4", "Thu, Dec 24", "Until Mon, Jan 4". */
export const noticeWhen = ({ from, to }: Notice) => (from ? whenText({ from, to: to === from ? undefined : to }) : `Until ${whenText({ from: to })}`);

/** "In 3 days", "Today"; "" once it is on: its last day may be the one things open again. */
export const aheadText = ({ from, to }: Notice, today: string) => (from && (today < from || from === to) ? leftText({ from }, today) : "");

const ASK = ["notices", "announcements", "closed", "closures"];
/** Whether q asks for the notices: "first" when it says nothing else, "last" when it does ("closed area"); a word typed in part counts from four letters. */
export function asksNotices(q: string): "first" | "last" | null {
  const ws = words(q), asks = ws.filter((w) => w.length > 3 && ASK.some((a) => a.startsWith(w)));
  return !asks.length ? null : asks.length === ws.length ? "first" : "last";
}
