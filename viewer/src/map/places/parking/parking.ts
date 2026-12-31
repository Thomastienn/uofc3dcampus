// The university's car parks (data/parking.json, scripts/fetch_parking.py): who may park in each, what it costs and how
// many stalls it has, as the university's pages and OSM give them. On the map and in search they take the place of OSM's
// own markers for the same lots. Pure but for loadParking, so it can be tested.
import { academicDay, type AcademicDates } from "../../../campus/facts/hours/academic.ts";
import { campusClock, campusIso } from "../../../campus/facts/hours/hours.ts";
import { row } from "../../../campus/facts/placeSources.ts";
import { pageRead, readOn, type FactSource } from "../../../campus/facts/sources.ts";
import type { Marks } from "../../ground/osmGround.ts";
import { addCredits, ui, type PoiRef } from "../../../ui/store.ts";
import type { Credit } from "../amenities.ts";

/** One way a lot is used. public: a driver with no permit may park there "always", "later" (weekdays from
 *  Parking.publicAfter, weekends and holidays) or "no" (permit only). rate: as the Parking Rates page prices it; null: not listed there. */
export interface LotKind { id: string; label: string; detail: string; public: "always" | "later" | "no"; rate: string | null }
/** name: the university's ("Lot 10", "NOR"); label: what a code stands for ("North Oval"). stalls: OSM's count, or an
 *  estimate from the lot's area (basis). seen: the cars counted on the aerial photo of data/parking_seen.json; null when not counted.
 *  photos: cars counted on each year's photo (Parking.photos); expect: the share of stalls likely taken at midday on each kind of day,
 *  from all those photos (a guess; exams has no photo), null without a class-day photo. expectRange: the lowest and highest share likely,
 *  held by 8 lots in 10 on past photos; only for the kinds of day it held on when tested (not class days).
 *  attrs: its row of the university's map layer, whose DETAILS may say a kind the pages do not. */
export interface Lot {
  name: string; label: string | null; x: number; z: number; kinds: LotKind[];
  stalls: { n: number; basis: "osm" | "estimate"; accessible?: number } | null; seen?: { cars: number } | null;
  photos?: Record<string, number>; expect?: Partial<Record<DayKind, number>> | null;
  expectRange?: Partial<Record<DayKind, [number, number]>>;
  attrs: { DETAILS?: string | null } | null; osm: { id?: string; tags: { name?: string } }[];
}
/** One year's aerial photo. day: the day it was flown over campus, null when not known (guess then says which it likely was in why).
 *  when: the kind of day; only "term" is during classes. */
export interface Photo { year: string; day: string | null; when: "term" | "summer" | "weekend" | "holiday" | "closed"; why: string; guess: boolean }
/** A kind of day the parking was seen on: a weekday of fall or winter classes, one of their exams, block week or term break, of spring or summer term, or a weekend or holiday. */
export type DayKind = "term" | "exams" | "summer" | "off";
/** A term and its undergraduate classes, first and last day ("2026-09-01"). */
export interface Term { name: string; start: string; end: string; classes: [string, string] }
/** expectMiss: how far off Lot.expect was on average, as a share of a lot, tested on the newest photo of each kind of day.
 *  checked: the day the pages were read; osmRead: the day OSM was; publicAfter: the hour "later" lots open to everyone on a weekday. */
export interface Parking {
  formatVersion: 1; checked: string; osmRead: string; ratesYear: string; sources: { find: string; rates: string }; credits: Credit[];
  publicAfter: number; payment: string[]; lots: Lot[]; photos?: Photo[]; terms?: Term[]; expectMiss?: Partial<Record<DayKind, number>>;
}

export const lotName = (l: Lot) => (l.label ? `${l.label} (${l.name})` : l.name);
/** The lot as a map place: what search lists, the map tags and a route starts from. */
export const lotSpot = (l: Lot): PoiRef => ({ kind: "lot", name: lotName(l), sub: ["Parking", kindsSay(l)].filter(Boolean).join(" · "), x: l.x, z: l.z });
/** The university's lot a map place is, if any. */
export const lotOf = (p: Parking | null, s: { name: string; x: number; z: number }) => p?.lots.find((l) => l.x === s.x && l.z === s.z && lotName(l) === s.name);

/** Whether "later" lots are open to everyone at `at`: from hour `after` on a weekday, all day on weekends and holidays. Which
 *  days are holidays the parking pages do not list: we take the days the university is closed. A term break is none. */
export function laterOpen(a: AcademicDates | null, at: Date, after: number): boolean {
  const { day, min } = campusClock(at);
  return day % 6 === 0 || min >= after * 60 || academicDay(a, campusIso(at).slice(0, 10)).kind === "closure";
}
/** The kinds of l a driver with no permit may use. later: laterOpen then. */
export const publicKinds = (l: Lot, later: boolean): LotKind[] => l.kinds.filter((k) => k.public === "always" || (k.public === "later" && later));

/** A way to park in a few words: "$5.50 an hour", "$6.50 to $10.50 a day" where the time sets the price, or its name where the price is
 *  not the lot's own or, as for a permit, already paid. */
export function brief(k: LotKind): string {
  if (k.public === "no" || !k.rate?.startsWith("$")) return k.label;
  const [a, b] = k.rate.split("; ").map((r) => /^\$([\d.]+) (\w+ \w+)/.exec(r));
  if (a && b && a[2] === b[2]) return `$${[a[1], b[1]].sort((x, y) => +x - +y).join(" to $")} ${a[2]}`;
  return k.rate.split(/[,;]/)[0];
}
/** The same in short lines for who picks a lot by its price. note: from when it holds, that only some stalls have it, what hourly lots cost where these
 *  stalls' own price is not given, or that none is listed. most: the most a day costs. */
export function priceLines(k: LotKind): { price: string; note?: string; most?: string } {
  if (k.public === "no") return { price: k.label };
  const [price, from] = brief(k).split(/ (?=after )/), hourly = /^Hourly lots are (\$[\d.]+ an hour)/.exec(k.rate ?? "")?.[1];
  const note = from ?? (hourly ? `Hourly lots: ${hourly}` : !k.rate ? "price not listed" : k.id === "someHourly" ? "some stalls" : undefined);
  return { price, note, most: hourly ? undefined : /^\$[^;,]+, ([^;]+)$/.exec(k.rate ?? "")?.[1] };
}
/** The permits a lot takes in two lines for who has one or wants one: what the first costs, then which they are. */
export function permitLines([first, ...others]: LotKind[]): { price: string; note?: string } {
  const mine = /\(student permit\)$/.test(first.rate ?? "") ? `Student ${first.label.toLowerCase()}` : first.label;
  const all = [mine, others.length && `or ${others.map((k) => k.label.replace(/ permit$/, "").toLowerCase()).join(", ")}`].filter(Boolean).join(", ");
  return first.rate ? { price: first.rate.replace(/ \(.*\)$/, ""), note: all } : { price: all };
}
/** A lot's ways to park: what anyone can use, before the permits. */
export const inOrder = (lot: Lot) => [...lot.kinds].sort((a, b) => +(a.public === "no") - +(b.public === "no"));

/** The kinds in a line ("Hourly, Motorcycle permit"), else what the university's map layer says of the lot; "" when neither says. */
export const kindsSay = (l: Lot, kinds = l.kinds) => kinds.map((k) => k.label).join(", ") || (kinds === l.kinds && l.attrs?.DETAILS) || "";
/** An hour of the day on the app's clock: 15.5 is "15:30". */
export const hourSay = (h: number) => [Math.floor(h), Math.round((h % 1) * 60)].map((x) => String(x).padStart(2, "0")).join(":");
/** The pages' printed times on the same clock: "after 3:30 p.m." is "after 15:30". */
export const in24 = (text: string) => text.replace(/\b(\d+)(?::(\d+))? ([ap])\.m\./g, (_, h, m = 0, half) => hourSay((h % 12) + (half === "p" ? 12 : 0) + m / 60));

/** How full a lot looked with `cars` parked (by default those on the 2026 photo): the share of its spaces with a car,
 *  and that in words and as its bar's colour; null when not counted. */
export function fullness(l: Lot, cars = l.seen?.cars): { share: number; say: string; tone: "error" | "warning" | "success" } | null {
  if (cars == null || !l.stalls) return null;
  const share = Math.min(1, cars / l.stalls.n);
  const say = share >= 0.9 ? "Full" : share >= 0.7 ? "Mostly full" : share >= 0.4 ? "Some room" : "Plenty of room";
  return { share, say, tone: share >= 0.9 ? "error" : share >= 0.7 ? "warning" : "success" };
}
/** The same as it likely is at midday on that kind of day; null where the photos do not say. */
export function likelyFull(l: Lot, kind: DayKind | null) {
  const likely = kind ? l.expect?.[kind] : undefined;
  return likely != null && l.stalls ? fullness(l, likely * l.stalls.n) : null;
}

/** The kind of day `at` is on campus; null past the terms known. Between terms (the winter closure) counts as off, as a holiday
 *  does; a weekday of a term break counts as one of exams: staff are in, and no classes meet. The terms run years past the
 *  registrar's dates, which say only whether the day is a holiday or in a break (academic.test.ts: the two agree on the terms). */
export function dayKind(terms: Term[], a: AcademicDates | null, at: Date): DayKind | null {
  const date = campusIso(at).slice(0, 10), { kind } = academicDay(a, date);
  if (!terms.length || date > terms[terms.length - 1].end) return null;
  const t = terms.find((t) => t.start <= date && date <= t.end);
  if (campusClock(at).day % 6 === 0 || !t || kind === "closure") return "off";
  if (/^(Spring|Summer)/.test(t.name)) return "summer";
  return t.classes[0] <= date && date <= t.classes[1] && kind !== "break" ? "term" : "exams";
}

/** The page the rates in a lot's or Where to park's list come from. */
export function ratesRow(p: Parking): FactSource | undefined {
  const c = p.credits.find((c) => c.what.includes("rates"));
  return c && { ...row(c, "Who may park, and rates"), url: p.sources.rates, date: pageRead({ read: p.checked, changed: c.changed }) };
}

/** How far off the guesses of how full were, or "" where not tested: a driver told "some room" should know how much to trust it. */
function missSay({ expectMiss: m }: Parking): string {
  if (m?.term == null || m.summer == null || m.off == null) return "";
  const [term, summer, off] = [m.term, m.summer, m.off].map((s) => `${Math.round(s * 100)}%`);
  return ` Tested on newer photos, guesses were off by ${term} of the spaces on a class day, ${summer} in summer and ${off} on a day off.`;
}

/** Where 8 in 10 lots with such a guess were on past photos, or "" for a kind of day it did not hold on. */
function rangeSay({ expectRange: r }: Lot): string {
  const say = ([k, when]: [DayKind, string]) => (r?.[k] ? [`${Math.round(r[k][0] * 100)} to ${Math.round(r[k][1] * 100)}% full ${when}`] : []);
  const said = ([["summer", "on a summer weekday"], ["off", "on a weekend or holiday"]] as [DayKind, string][]).flatMap(say);
  return said.length ? ` This lot is likely ${said.join(" and ")}: 8 in 10 lots with such a guess were in that range.` : "";
}

/** Each source behind a lot's card, with what it leaves out. */
export function lotSources(l: Lot, p: Parking, a: AcademicDates | null): FactSource[] {
  const s = l.stalls, credit = (start: string) => p.credits.find((c) => c.what.startsWith(start));
  const map = credit("Parking lot"), osm = credit("Car park outlines"), photo = credit("Aerial photo of"), rates = ratesRow(p);
  const years = Object.keys(l.photos ?? {}).length, osmRow = (what: string, kind: FactSource["kind"] = "fact", note?: string) => osm && { ...row(osm, what, kind, note), date: readOn(p.osmRead) };
  const guess = s?.basis === "estimate";
  return [
    rates && (l.kinds.length ? rates : { ...rates, kind: "unknown" as const, note: "These pages do not list this lot." }),
    l.attrs ? map && row(map, l.attrs.DETAILS && !l.kinds.length ? "Name, position and use" : "Name and position") : osmRow("Name and position"),
    s ? osmRow("Number of spaces", guess ? "guess" : "fact", guess ? "Estimated from the lot’s paved area, and never below the cars seen on the photo." : undefined)
      : osmRow("Number of spaces", "unknown", "This source gives no count for this lot."),
    s && l.seen && photo && {
      ...row(photo, "How full at midday", "guess", `Cars counted by software on ${years > 1 ? `${years} years of aerial photos` : "an aerial photo"}.${l.expect ? missSay(p) + rangeSay(l) : ""}`), date: "latest photo September 2026",
    },
    a && (l.expect || l.kinds.some((k) => k.public === "later")) && { ...row(a.credits[0], "Holidays and term breaks"), date: readOn(a.fetched) },
  ].filter((x): x is FactSource => !!x);
}

/** OSM names a lot "University of Calgary Lot 09"; the baked markers drop the university (map/ground/osmGround.ts). */
const bare = (n = "") => n.replace(/^University of Calgary /i, "");
/** An OSM marker this near a lot of its name is that lot; farther it is another campus's ("Lot 5" at Foothills). */
const SAME_M = 300;
/** The map's car park markers with the university's lots in place of OSM's markers for them; all OSM's own without p. */
export function withLots(osm: Marks["lots"], p: Parking | null): Marks["lots"] {
  if (!p) return osm;
  const ours = p.lots.flatMap((l) => l.osm.map((e) => ({ name: bare(e.tags.name), x: l.x, z: l.z })));
  return [...osm.filter((m) => !ours.some((o) => o.name === bare(m.name) && Math.hypot(o.x - m.x, o.z - m.z) < SAME_M)), ...p.lots.map(lotSpot)];
}

const kind24 = (k: LotKind): LotKind => ({ ...k, label: in24(k.label), detail: in24(k.detail), rate: k.rate && in24(k.rate) });
let loading: Promise<Parking | null> | undefined;
/** data/parking.json, fetched once; null without it: the map keeps OSM's markers and no lot has facts. */
export const loadParking = () =>
  (loading ??= fetch("/parking.json").then((r) => r.json()).then((file: Parking) => {
    const parking = { ...file, lots: file.lots.map((l) => ({ ...l, kinds: l.kinds.map(kind24) })) };
    return ui.set({ parking }), addCredits(parking.credits), parking;
  })
    .catch((e) => (console.warn("no parking.json", e), (loading = undefined), null)));

/** data/parking_seen.json (scripts/count_parked.py): fields names each car's numbers ("x", "z", "heading", "length", "width", ...); outline: world metres, x east, z south. */
export interface Seen { fields: string[]; lots: Record<string, { cars: number[][]; outline: number[][] }> }

let seen: Promise<Seen | null> | undefined;
/** The file, fetched once; null without it. Here and not in LotSeen.tsx: the map modes (campus/modes/zones.ts) read it too,
 *  and must not pull the overlay's React and Astryx into the map's chunk. */
export const loadSeen = () => (seen ??= fetch("/parking_seen.json").then((r) => r.json() as Promise<Seen>).catch(() => ((seen = undefined), null)));

const years = new Map<number, Promise<Seen | null>>();
/** The cars counted on an earlier photo, one of Parking.photos (the last of those is loadSeen's), fetched when first asked for; null when it
 *  does not load, and tried again on the next ask. */
export function loadYear(year: number): Promise<Seen | null> {
  if (String(year) === ui.get().parking?.photos?.at(-1)?.year) return loadSeen();
  if (!years.has(year)) years.set(year, fetch(`/parking_seen_years/${year}.json`).then((r) => r.json() as Promise<Seen>)
    .catch((e) => (console.warn(`no car count for ${year}`, e), years.delete(year), null)));
  return years.get(year)!;
}
