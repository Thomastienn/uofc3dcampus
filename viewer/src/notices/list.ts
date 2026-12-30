// The university's notices (data: scripts/fetch_notices.py, kept by the Worker's timer in feed.ts): which are in force or still ahead,
// and the words that ask for them in search. Pure.
import type { HoursRow } from "../campus/facts/hours/hours.ts";
import type { ClubsFile } from "../clubs/list.ts";
import { dayText } from "../dates/list.ts";
import { words } from "../map/places/query/match.ts";

/** One notice as its page prints it. from, to: the first and last day its words name, no from when they say only when it ends; reopens: the day they say things open again; place: a data/places.json id, when it is about that place alone. */
export interface Notice { title: string; text: string; from?: string; to: string; reopens?: string; place?: string }
/** hours: the whole of Campus Security's current list, its rows by building code. A source's read: the day its notices were read, older after a page that failed. */
export interface NoticesFile {
  formatVersion: 1;
  hours: { updated: string; fetched: string; buildings: Record<string, HoursRow[]> };
  sources: { id: string; name: string; page: string; read: string; notices: Notice[] }[];
  /** The student clubs, which the same job reads and the server hands out apart (/api/clubs): every visit loads this file, and few open the clubs. */
  clubs?: ClubsFile;
}
export type Listed = Notice & { source: string; page: string; read: string };

/** The notices not over by `today`: those on now in the pages' own order (the campus closure leads its page), then the ones ahead, soonest first. place: only those about that place. */
export const listed = (f: NoticesFile | null, today: string, place?: string): Listed[] => {
  const starts = ({ from }: Notice) => (from && from > today ? from : today);
  return (f?.sources ?? []).flatMap((s) => s.notices.map((n) => ({ ...n, source: s.name, page: s.page, read: s.read })))
    .filter((n) => today <= n.to && (!place || n.place === place))
    .sort((a, b) => starts(a).localeCompare(starts(b)));
};

/** When it matters, in one line: "Reopens Mon, Jan 4", "Until Wed, Dec 30", "Today"; ahead: "From Thu, Dec 24, reopens Mon, Jan 4", "Fri, Jan 15". */
export function noticeWhen({ from, to, reopens }: Notice, today: string): string {
  const end = reopens && reopens >= today ? `reopens ${reopens === today ? "today" : dayText(reopens)}` : `until ${to === today ? "today" : dayText(to)}`;
  if (from && from === to) return from === today ? "Today" : dayText(from);
  return from && from >= today ? `From ${from === today ? "today" : dayText(from)}, ${end}` : end[0].toUpperCase() + end.slice(1);
}

/** The title without "Upcoming", which the line under it says better, and the text without a first sentence that is the title again. */
export function noticeSay({ title, text }: Notice): { title: string; text: string } {
  const short = title.replace(/^Upcoming (scheduled )?/i, "");
  return { title: short[0].toUpperCase() + short.slice(1), text: text.startsWith(title) && /^[.!?:]\s/.test(text.slice(title.length)) ? text.slice(title.length + 1).trim() : text };
}

const ASK = ["notices", "announcements", "closed", "closures"];
/** Whether q asks for the notices: "first" when it says nothing else, "last" when it does ("closed area"); a word typed in part counts from four letters. */
export function asksNotices(q: string): "first" | "last" | null {
  const ws = words(q.replace(/\bclose to\b/gi, " ")), asks = ws.filter((w) => w.length > 3 && ASK.some((a) => a.startsWith(w)));
  return !asks.length ? null : asks.length === ws.length ? "first" : "last";
}
