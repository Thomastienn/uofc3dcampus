// The page about parking lots and their rates: what a visitor pays, the public lots, then permits. Pure.
import { inside } from "../geometry.ts";
import type { Amenities } from "../map/places/amenities.ts";
import { lotName, type Lot, type LotKind, type Parking } from "../map/places/parking/parking.ts";
import { count, day, esc, fit, fold, glance, mapLink, type Page } from "./page.ts";

type Use = Pick<LotKind, "label" | "detail" | "public" | "rate">;
/** How a lot is used. One that the rates page leaves out has only the word of the university's map, if any. */
export function uses({ kinds, attrs }: Lot): Use[] {
  if (kinds.length) return kinds;
  const says = attrs?.DETAILS, open = /^public/i.test(says ?? "");
  return [{ label: says ?? "Use not known", detail: says ? `${says} on the university's map, with no rate listed` : "The university's pages do not say who can park here.",
    public: open ? "always" : "no", rate: null }];
}

/** Lots by how they are used, then by rate, the use and the rate with most lots first. */
export function byUse(lots: Lot[]): { use: Use; n: number; rates: [rate: string | null, lots: Lot[]][] }[] {
  const all = new Map<string, { use: Use; rates: Map<string | null, Lot[]> }>();
  for (const l of lots) for (const use of uses(l)) {
    const { rates } = all.get(use.detail) ?? all.set(use.detail, { use, rates: new Map() }).get(use.detail)!;
    rates.set(use.rate, [...rates.get(use.rate) ?? [], l]);
  }
  return [...all.values()].map(({ use, rates }) => ({ use, n: [...rates.values()].flat().length, rates: [...rates].sort((a, b) => b[1].length - a[1].length) })).sort((a, b) => b.n - a.n);
}

/** A rate as tiles: "$5.50 an hour, $24 a day at most" is $5.50 and $24, each with what it buys and where. */
const prices = (rate: string, where: string) => rate.split(/[,;] (?=\$)/).map((x): [string, string] => { const [, price, per] = /^(\$[\d.]+) (.+)$/.exec(x) ?? ["", x, ""]; return [esc(price), esc([per, where].filter(Boolean).join(", "))]; });
const names = (lots: Lot[]) => new Intl.ListFormat("en-GB").format(lots.map(lotName));
const CSS = ".lots{padding:0;list-style:none}.lots li{display:flex;align-items:center;gap:.5rem}.lots a{flex:none}";

export function parkingPage(p: Parking, { closed = [], credits: from }: Pick<Amenities, "closed" | "credits">): Page {
  const shut = (l: Lot) => closed.find(({ ring }) => inside([l.x, l.z], ring))?.note;
  const lots = [...p.lots].sort((a, b) => a.name.localeCompare(b.name, "en", { numeric: true })), groups = byUse(lots);
  const open = lots.filter((l) => !shut(l)), free = open.filter((l) => uses(l).some((u) => u.public !== "no")).length;
  // the hourly and the flat rate that most open lots have
  const [hourly, flat] = ["hourly", "flat"].map((id) => byUse(open.map((l) => ({ ...l, kinds: l.kinds.filter((k) => k.id === id && k.rate) })).filter((l) => l.kinds.length))[0]?.rates[0]);
  const list = (rates: [string | null, Lot[]][]) => rates.map(([rate, ls]) => `${rate || rates.length > 1 ? `<p>${esc(rate ?? "No rate listed")}</p>` : ""}<ul class="jump lots">${ls.map((l) =>
    `<li>${mapLink({ place: lotName(l) }, lotName(l))}${shut(l) ? `<span>Closed: ${esc(shut(l))}</span>` : ""}</li>`).join("")}</ul>`).join("");
  const at = (when: LotKind["public"]) => groups.filter((g) => g.use.public === when);
  const pay = [hourly && `${hourly[0]} in hourly lots`, flat && `${flat[0]!.split(";")[0]} in ${names(flat[1])}`].filter(Boolean).join(", or ");
  return {
    path: "/parking/", title: `UCalgary parking rates ${p.ratesYear} and visitor lots`,
    description: fit(155, ...[` ${free} lots have public parking.`, ""].map((more) => `UCalgary visitor parking ${p.ratesYear}: ${pay}.${more}`)),
    h1: "UCalgary parking rates and lots",
    lead: glance([...(hourly ? prices(hourly[0]!, "hourly lots") : []), ...(flat ? prices(flat[0]!, names(flat[1])) : [])]),
    body: `<p class="note">Rates for ${esc(p.ratesYear)}, checked ${day(p.checked)}. ${free} of the ${lots.length} lots and parkades have public parking at least some of the time.</p>
<h2>Public parking</h2>${[...at("always"), ...at("later")].map((g) => `<h3>${esc(g.use.detail)}</h3>${list(g.rates)}`).join("")}
<h2>How to pay</h2><ul>${p.payment.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
<h2>Permits and reserved lots</h2>${at("no").map((g) => fold(g.use.label, count(g.n, "lot"), `<p>${esc(g.use.detail)}</p>${list(g.rates)}`)).join("")}`,
    css: CSS, line: `${lots.length} parking lots with who can park and ${p.ratesYear} rates`, read: p.checked, sources: [...p.credits, ...(lots.some(shut) ? from.filter((c) => c.what === "Construction areas") : [])],
  };
}
