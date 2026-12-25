// What the weather pill says of the Worker's answer (read.ts) at a moment: the warnings in effect at campus, worst first, then bad air. Pure.
import { CAMPUS_TZ } from "../campus/facts/hours/hours.ts";
import { PAGE, STATION, type Alert, type Answer } from "./read.ts";

/** An air reading older than this says nothing of now. */
const STALE = 3 * 3600e3;
/** From here Environment Canada calls the risk high, and above 10 very high (HEALTH). */
const HIGH = 7, VERY = 10;
/** Its health messages by risk, for people at risk and for everyone (read 2026-12-24): the gist below is of these. */
const HEALTH = "https://weather.gc.ca/airquality/healthmessage_e.html";

const COLOURS = ["red", "orange", "yellow"] as const, TYPES = ["warning", "watch", "advisory"];
/** pill: a few words. title, when, gist, link: what a tap shows. */
export interface Item { pill: string; colour: (typeof COLOURS)[number]; title: string; when: string; gist: string; link: { label: string; url: string } }

const clock = new Intl.DateTimeFormat("en-CA", { timeZone: CAMPUS_TZ, weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const at = (ms: number) => clock.format(ms).replace(",", "");

/** "Yellow Warning - Extreme Cold" as "Extreme cold warning"; a title in another form stays as it is. */
export function short(title: string): string {
  const m = /^(?:\w+ )?(warning|watch|advisory) - (.+)$/i.exec(title);
  return m ? `${m[2][0].toUpperCase()}${m[2].slice(1).toLowerCase()} ${m[1].toLowerCase()}` : title;
}

/** One still listed past the end it was given holds until its text lapses. */
function until({ starts, ends, expires }: Alert, now: number) {
  if (!ends || ends <= now) return `Until ${at(expires)}, unless renewed`;
  return starts && starts > now ? `From ${at(starts)} to ${at(ends)}` : `Until ${at(ends)}`;
}

function alerts(w: Answer, now: number): Item[] {
  return (w.federal?.alerts ?? []).filter((a) => Math.max(a.ends ?? 0, a.expires) > now)
    .map((a) => ({ ...a, colour: COLOURS.find((c) => c === a.colour) ?? ("yellow" as const) }))
    .sort((a, b) => COLOURS.indexOf(a.colour) - COLOURS.indexOf(b.colour) || TYPES.indexOf(a.type) - TYPES.indexOf(b.type))
    .map((a) => ({ pill: short(a.title), colour: a.colour, title: short(a.title), when: until(a, now), gist: a.text.split(/\n\s*\n/)[0], link: { label: "Environment Canada", url: PAGE } }));
}

/** By the newest reading not too old, the station's when both are for the same hour. */
function badAir({ city, federal }: Answer, now: number): Item[] {
  const all = [city && { ...city.air, of: `${STATION} station` }, federal?.air && { ...federal.air, of: "Calgary" }].filter((x) => !!x);
  const air = all.filter((a) => a.at <= now && now - a.at <= STALE).sort((a, b) => b.at - a.at)[0];
  if (!air || air.value < HIGH) return [];
  const very = air.value > VERY;
  return [{
    pill: very ? "Very bad air" : "Bad air", colour: very ? "red" : "orange", title: `Air quality ${very ? "10+, very high" : `${air.value}, high`} risk`, when: `${air.of}, ${at(air.at)}`,
    gist: very ? "Reduce or reschedule strenuous activities outdoors. Avoid them if you are at risk." : "Reduce or reschedule strenuous activities outdoors if you are at risk or have symptoms.",
    link: { label: "What to do, by Environment Canada", url: HEALTH },
  }];
}

export const current = (w: Answer | null, now: number): Item[] => (w ? [...alerts(w, now), ...badAir(w, now)] : []);
