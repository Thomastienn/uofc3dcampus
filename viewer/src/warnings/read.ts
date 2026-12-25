// Reads official weather warnings and the air quality index for the Worker's /api/warnings (booking/worker.ts).
// Environment Canada: the state its forecast page for the campus point carries. Its open data address for alerts is barred by that
// host's robots.txt, and its public alerts feed has neither the full text nor an end time. The page also gives Calgary's hourly index.
// The City of Calgary: the index of the station nearest campus, a dataset it refreshes only about every 6 hours.
import { UTC_OFFSET } from "../events/read.ts";
import { LAT, LON } from "../life/clock.ts";

/** Also the page the card links to. */
export const PAGE = `https://weather.gc.ca/en/location/index.html?coords=${LAT.toFixed(3)},${LON.toFixed(3)}`;
export const STATION = "Calgary Varsity";
export const CITY = "https://data.calgary.ca/resource/g9s5-qhu5.json?" + new URLSearchParams({
  $select: "readingdate,value", $where: `station_name='${STATION}' AND parameter='Air Quality Health Index' AND value IS NOT NULL`, $order: "readingdate DESC", $limit: "1",
});

/** One in effect at campus. id: the same through its updates. title: "Yellow Warning - Wind". Times in ms since 1970; starts, ends: when the
 *  weather itself is expected to, null when not said; expires: when this text lapses unless renewed. */
export interface Alert { id: string; type: "warning" | "watch" | "advisory"; colour: string; title: string; text: string; issued: number; starts: number | null; ends: number | null; expires: number }
/** The Air Quality Health Index, whole, and the hour it is for. */
export interface Air { value: number; at: number }
/** at: when this Worker read the source. air: null when the page gives none. */
export interface Federal { at: number; alerts: Alert[]; air: Air | null }
export interface City { at: number; air: Air }
/** Null: that source could not be read. */
export interface Answer { federal: Federal | null; city: City | null }

type Raw = Record<string, unknown>;
const text = (v: unknown, most: number) => (typeof v === "string" && v.trim() && v.length <= most ? v.trim() : null);
const time = (v: unknown) => (typeof v === "string" && v.length < 40 && Date.parse(v)) || null;
const index = (v: unknown) => (typeof v === "number" && v >= 0 && v < 100 ? Math.round(v) : null);
const COLOURS = ["yellow", "orange", "red"];

/** A statement, one that has ended, and one that is not understood are left out. */
function readAlert(a: Raw): Alert[] {
  const { type } = a, id = text(a.alertId, 80), title = text(a.bannerText, 120), body = text(a.text, 10_000), issued = time(a.issueTime), expires = time(a.expiryTime);
  if ((type !== "warning" && type !== "watch" && type !== "advisory") || a.status !== "active" || a.transitionStatus === "ended") return [];
  if (!id || !title || !body || !issued || !expires) return [];
  return [{ id, type, colour: COLOURS.find((c) => c === a.colour) ?? "", title, text: body, issued, starts: time(a.eventOnsetTime), ends: time(a.eventEndTime), expires }];
}

/** Throws when the page is not understood or is for another point, so a changed page shows as no data. */
export function readPage(html: string, at: number): Federal {
  const state = /window\.__INITIAL_STATE__=(\{.*?\})(?:;\(function|<\/script>)/s.exec(html);
  const here = state && (JSON.parse(state[1]) as { location?: { location?: Record<string, Raw> } }).location?.location?.[`${LAT.toFixed(8)}-${LON.toFixed(8)}`];
  if (!here || !Array.isArray(here.alerts)) throw new Error("the forecast page was not understood");
  const aqhi = here.aqhi as Raw | undefined, value = index(aqhi?.aqhiVal), hour = aqhi?.epochTime;
  return { at, alerts: here.alerts.slice(0, 20).flatMap((a) => readAlert(a ?? {})), air: value !== null && typeof hour === "number" ? { value, at: hour * 1000 } : null };
}

/** The dataset's one row asked for, its hour on Calgary's clock. */
export function readCity(rows: unknown, at: number): City {
  const row = (Array.isArray(rows) ? rows[0] : null) as Raw | null, value = index(Number(row?.value ?? NaN)), hour = time(`${row?.readingdate}Z`);
  if (value === null || !hour) throw new Error("the City's air quality was not understood");
  return { at, air: { value, at: hour - UTC_OFFSET } };
}

async function get(url: string, fetcher: typeof fetch) {
  const r = await fetcher(url, { headers: { "User-Agent": "campus-map-warnings-reader/1.0" }, signal: AbortSignal.timeout(10e3) });
  if (!r.ok) throw new Error(`warnings: ${r.status}`);
  return r;
}
export const fetchFederal = async (fetcher: typeof fetch = fetch) => readPage(await (await get(PAGE, fetcher)).text(), Date.now());
export const fetchCity = async (fetcher: typeof fetch = fetch) => readCity(await (await get(CITY, fetcher)).json(), Date.now());
