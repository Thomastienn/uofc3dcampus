// Reads the season page of the School of Creative and Performing Arts (feeds.ts): its dance, drama and music shows. A
// title is a heading or the bold first line of a paragraph; below it comes a line such as "MARCH 11–13 • 7:30 PM •
// UNIVERSITY THEATRE • $22/$17". Only title, link, date, time, hall and price are kept, never the descriptions. Pure.
import { plain, UTC_OFFSET, web, type CampusEvent } from "./read.ts";

const DAY = 864e5;
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"];
const MONTH = "(?:JANUARY|FEBRUARY|MARCH|APRIL|MAY|JUNE|JULY|AUGUST|SEPTEMBER|OCTOBER|NOVEMBER|DECEMBER)";
/** "NOVEMBER 21 & 22", "MARCH 11–13", "NOVEMBER 23 to 27", "OCTOBER 30 - NOVEMBER 7". */
const DATES = new RegExp(`^${MONTH} \\d{1,2}(?: ?(?:&|,|and|to|[-–—]) ?(?:${MONTH} )?\\d{1,2})*$`, "i");
const TIME = /^(\d{1,2})(?::(\d\d))? ?([AP])\.?M\.?$/i;
/** Venues of the season that are not on campus. */
const AWAY = /^(Contemporary Calgary|Knox United Church|Bella Concert Hall)$/i;
/** Words search finds a section's shows by; the page names a section only in its picture's text. */
const SECTION: Record<string, string[]> = { Dance: ["Dance"], Drama: ["Drama"], Music: ["Music", "Concert"] };

const SMALL = new Set(["a", "an", "and", "at", "by", "for", "from", "in", "of", "on", "or", "the", "to", "with"]);
/** shortcut: an acronym not listed comes out as "Abc"; add it when the page prints one. */
const KEEP: Record<string, string> = { ucalgary: "UCalgary", rbc: "RBC", scpa: "SCPA", cbc: "CBC", ii: "II", iii: "III" };
/** Words printed all in capitals, in title case; a text with small letters of its own ("MoRFlix") stays. */
export const titleCase = (s: string) => (s !== s.toUpperCase() ? s : s.toLowerCase().replace(/\p{L}[\p{L}'’]*/gu, (w, at: number) =>
  KEEP[w] ?? (SMALL.has(w) && at > 0 && !/[-–:] $/.test(s.slice(0, at)) ? w : w[0].toUpperCase() + w.slice(1))));

/** Each day a date line names, as UTC midnights; a range gives every day in it. [] when it makes no sense. */
function daysOf(line: string, season: number): number[] {
  const days: number[] = [];
  let month = -1;
  for (const [, sep, name, d] of line.matchAll(/(&|,|and|to|[-–—])? ?([A-Z]{3,})? ?(\d{1,2})/gi)) {
    if (name) month = MONTHS.indexOf(name.slice(0, 3).toUpperCase());
    // a season runs from September to the next spring
    const day = Date.UTC(season + (month < 7 ? 1 : 0), month, +d), last = days.at(-1);
    if (new Date(day).getUTCMonth() !== month || (last !== undefined && (day <= last || day - last > 60 * DAY))) return [];
    if (last !== undefined && /^(to|[-–—])$/i.test(sep ?? "")) for (let t = last + DAY; t < day; t += DAY) days.push(t);
    days.push(day);
  }
  return days;
}

/** The shows of the season page, one event for each day; a show whose date does not read is left out. Throws when the page
 *  names no season or no show reads. */
export function readShows(html: string, host: string): CampusEvent[] {
  const season = /<h1\b[^>]*>[^<]*\b(20\d\d)-\d\d Season/i.exec(html)?.[1];
  if (!season) throw new Error("no season in the heading");
  const text = (s: string) => plain(s.replace(/<[^>]*>/g, ""), 200);
  const out: CampusEvent[] = [];
  let tags: string[] = [], heading = "";
  for (const block of html.split(/<(?=(?:h[1-6]|p|img)\b)/i)) {
    if (/^img/i.test(block)) { tags = SECTION[/\balt="[^"]*\b(Dance|Drama|Music)\b[^"]*Season"/.exec(block)?.[1] ?? ""] ?? tags; continue; }
    // h1 and h2 name a section, not a show
    if (/^h/i.test(block)) { heading = /^h[3-6]/i.test(block) ? `<${block}` : ""; continue; }
    const lines = `<${block}`.split(/<br\b[^>]*>/i);
    const head = text(heading) ? heading : /^<p\b[^>]*>\s*<(a|strong)\b/i.test(lines[0]) ? lines[0] : "", title = titleCase(text(head));
    heading = "";
    for (const line of lines) {
      if (!line.includes("•")) continue;
      const [when, ...facts] = text(line).split("•").map((s) => s.trim()).filter(Boolean);
      if (!title || !DATES.test(when)) continue;
      const time = facts.map((f) => TIME.exec(f)).find(Boolean), price = facts.find((f) => /\$|^free$/i.test(f)) ?? "";
      const place = titleCase(facts.find((f) => f !== price && !/\d ?[AP]\.?M\b/i.test(f)) ?? "");
      const url = web((/\bhref="([^"]*)"/.exec(head)?.[1] ?? "").trim().replace(/^\/\//, "https://"));
      for (const day of daysOf(when, +season)) {
        const from = day - UTC_OFFSET, start = time ? from + ((+time[1] % 12) + (/p/i.test(time[3]) ? 12 : 0)) * 3600e3 + +(time[2] ?? 0) * 60e3 : from;
        out.push({ title, host, start, end: time ? start : from + DAY, missing: time ? "end" : "time", place, url, tags: AWAY.test(place) ? [...tags, "Off-Campus"] : tags, price: /^free$/i.test(price) ? "Free" : price });
      }
    }
  }
  if (!out.length) throw new Error("no shows on the page");
  return out;
}
