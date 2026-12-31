// The campus time machine's facts for one year: which buildings stood, what was first completed, and the aerial photo its cars were
// counted on. Pure. A building with no date in the source is undated: never guessed, always drawn and marked.
import { yearBuilt } from "../modes/mapModes.ts";
import { unnamedSite } from "../sites.ts";
import { exteriorKind } from "../../ui/settings/models.ts";
import type { Facts } from "../facts/facts.ts";
import type { Parking, Photo, Seen } from "../../map/places/parking/parking.ts";

/** The slider's first year: Science A and Administration, the oldest dates the source gives. */
export const FIRST_YEAR = 1960;
/** The colour of what came after the year shown: its footprint on the map, its year's bar and its count on the card. */
export const LATER = "#f0935a";
export interface Named { id: string; name: string }

/** The two buildings a bridge's model (BR_<end>_<end>) joins; undefined for any other. */
export const bridged = (code: string) => /^BR_(\w+?)_(\w+)$/.exec(code)?.slice(1);
/** Still going up, so in no past year: drop it once the source dates it. */
const UNFINISHED = ["TFKB"];
/** The year building `code` was first completed, by the source; null: it gives no date. */
export const yearOf = (code: string, facts: Facts | null, names: Named[]) => yearBuilt(code, facts?.buildings[code]?.completion?.dates, names.find((b) => b.id === code)?.name);
/** Whether building `code` had been first completed by the end of `year`; null: the source gives no date. A bridge (BR_<end>_<end>)
 *  has no date of its own, but cannot hang between buildings that are not there. */
export function stood(code: string, year: number, facts: Facts | null, names: Named[]): boolean | null {
  const ends = bridged(code);
  if (ends) return ends.some((e) => stood(e, year, facts, names) === false) ? false : null;
  const y = yearOf(code, facts, names);
  return y === null ? (UNFINISHED.includes(code) ? false : null) : y <= year;
}

let words: Intl.ListFormat | undefined; // made for the first line said, not at the start (campus/facts/hours/hours.ts campusIso)
const list = (names: string[]) => (words ??= new Intl.ListFormat("en-CA")).format(names);
/** "Craigie Hall Block C" and "... Block D" as "Craigie Hall Blocks C and D". */
function grouped(names: string[]): string[] {
  const by = new Map<string, string[]>();
  for (const n of names) {
    const [, of = n, letter] = /^(.+) Block (\w)$/.exec(n) ?? [];
    by.set(of, [...(by.get(of) ?? []), ...(letter ? [letter] : [])]);
  }
  return [...by].map(([of, ls]) => (ls.length ? `${of} ${ls.length > 1 ? "Blocks" : "Block"} ${list(ls.sort())}` : of));
}
/** The buildings first completed in `year`, by the source; one with no known year is in none. */
export const completedIn = (year: number, facts: Facts, names: Named[]) => names.filter((b) => yearOf(b.id, facts, names) === year);
/** What was completed in the year, in one line. The source dates completion, not opening, so the line says completed; a building off the main campus names its own. */
export function yearLine(year: number, facts: Facts, names: Named[]): string | undefined {
  const done = completedIn(year, facts, names).map((b) => {
    const site = unnamedSite(b.id, b.name);
    return site ? `${b.name} (${site})` : b.name;
  });
  return done.length ? `Completed in ${year}: ${list(grouped(done.sort()))}.` : undefined;
}

/** Of today's buildings with floor plans, how many stood by the end of `year`, how many came later and how many have no date. */
export function tally(year: number, facts: Facts, names: Named[]) {
  const all = names.map((b) => stood(b.id, year, facts, names)), n = (is: boolean | null) => all.filter((x) => x === is).length;
  return { stood: n(true), later: n(false), undated: n(null) };
}
/** How many were completed in each year on the slider, from FIRST_YEAR to `last`. */
export const perYear = (last: number, facts: Facts, names: Named[]) => Array.from({ length: last - FIRST_YEAR + 1 }, (_, i) => completedIn(FIRST_YEAR + i, facts, names).length);

/** The aerial photo of `year`, if there is one; never a nearby year's. */
export const photoOf = (p: Parking | null, year: number): Photo | undefined => p?.photos?.find((x) => x.year === String(year));
export const carCount = (seen: Seen) => Object.values(seen.lots).reduce((n, l) => n + l.cars.length, 0);
/** Every counted car as dressing.ts places parked cars: flat x, z, rotation.y. The file's heading is degrees clockwise from east. */
export function carSpots(seen: Seen): number[] {
  const [x, z, h] = ["x", "z", "heading"].map((f) => seen.fields.indexOf(f));
  return Object.values(seen.lots).flatMap((l) => l.cars.flatMap((c) => [c[x], c[z], (-c[h] * Math.PI) / 180]));
}

/** The kinds of model a date could be given for; art, courts and small structures are outside the source. */
export const dated = (code: string) => exteriorKind(code) === "buildings" && !code.startsWith("STN_");

/** ?year=2010; null when absent, today's or later, or out of range. */
export function readYear(search: string, now: number): number | null {
  const y = /^\d{4}$/.exec(new URLSearchParams(search).get("year") ?? "")?.[0];
  return y && +y >= FIRST_YEAR && +y < now ? +y : null;
}
