// The pages about places across campus: food and study spots. Pure.
import { unnamedSite } from "../campus/sites.ts";
import { stated, type Place, type Places } from "../map/places/places.ts";
import { buildingPath, floorSay, type Building } from "./building.ts";
import { count, esc, fit, fold, glance, link, mapLink, rows, SAYS, type Page } from "./page.ts";

const credits = (places: Places, shown: Place[]) => places.credits.filter((c) => shown.some((p) => p.source === c.what));
const newest = (ds: (string | undefined)[]) => ds.filter((d) => d !== undefined).sort().at(-1)!;
const byName = (all: Building[]) => [...all].sort((a, b) => a.name.localeCompare(b.name));
const levelOf = (p: Place) => p.floorId?.split("/")[1].slice(1) ?? "";
/** Its floor inside a sentence: "floor G1". */
const onFloor = (p: Place) => floorSay(levelOf(p)).replace("F", "f");
/** "Good Earth Coffeehouse, TFDL and ICT": a list as it is said. */
const and = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}` : xs[0]);
/** In the order they first come. */
const grouped = <T>(xs: T[], key: (x: T) => string) => [...xs.reduce((m, x) => m.set(key(x), [...(m.get(key(x)) ?? []), x]), new Map<string, T[]>())];

// links as tall as a finger on a phone; the floors of a part
const CSS = ".rows a{display:inline-block;padding:.625rem 0;margin:-.625rem 0}h3+.rows li{padding:.5rem 0}.fold h3{margin:1rem 0 0;color:var(--soft);font-size:.875rem}.fold .rows i{align-self:start}summary small{flex:none}#chains+.rows span,#other+.rows span{line-height:2.25}.rows span a{padding:0;margin:0}";

/** A place on the map: with its spot, as camera/placeText.ts writes it, since five cafés have one name. */
const onMap = (p: Place, text = p.name) => mapLink({ place: `${p.name} @${[Math.round(p.x), Math.round(p.z), p.floorId].filter((x) => x !== null).join()}` }, text);

/** Mac Hall is two buildings: MacEwan Hall and the student centre. */
const MAC = ["MH", "MSC"];
/** A place in no building with a page says where it is in its name: "Subway (Yamnuska Hall)". */
const away = (p: Place) => / \((.+ Hall)\)$/.exec(p.name);
const plain = (p: Place) => p.name.replace(away(p)?.[0] ?? "", "");

export function foodPage(places: Places, all: Building[]): Page {
  const ps = places.places.filter((p) => p.kind === "food" || p.kind === "cafe"), sources = credits(places, ps);
  const mac = ps.filter((p) => MAC.includes(p.b!)), kind = (p: Place) => (p.kind === "cafe" ? "Coffee" : "Food");
  const whereIn = (p: Place) => (MAC.includes(p.b!) ? "Mac Hall" : p.b ?? away(p)?.[1] ?? "elsewhere on campus");
  const chains = grouped(ps, plain).filter(([, at]) => at.length > 1).sort((a, b) => b[1].length - a[1].length);
  const floors = grouped([...mac].sort((a, b) => levelOf(a).localeCompare(levelOf(b)) || a.name.localeCompare(b.name)), levelOf);
  const others: [string, Place[]][] = [
    ...byName(all).filter((b) => !MAC.includes(b.id)).map((b): [string, Place[]] => {
      const site = unnamedSite(b.id, b.name);
      return [`${link(buildingPath(b.id), `${b.name} (${b.id})`)}${site ? `, ${site}` : ""}`, ps.filter((p) => p.b === b.id)];
    }),
    ...grouped(ps.filter((p) => !p.b), whereIn).map(([name, at]): [string, Place[]] => [esc(name), at]),
  ];
  const tims = ps.filter((p) => p.name === "Tim Hortons");
  const timsSay = tims.length ? `Tim Hortons is in ${and(tims.map((p) => `${whereIn(p)}${p.floorId ? `, ${onFloor(p)}` : ""}`))}.` : "";
  const most = `Mac Hall has ${mac.length} of the ${ps.length} places to eat at UCalgary.`, chainSay = chains.map(([name, at]) => `${name}: ${and(at.map(whereIn))}.`);
  return {
    path: "/food/", title: "UCalgary food: Mac Hall food court, Tim Hortons and coffee",
    description: fit(SAYS, ...chainSay.map((_, i) => [most, timsSay, ...chainSay.slice(0, chainSay.length - i)].filter(Boolean).join(" ")), `${most} ${timsSay}`.trim()),
    h1: "Food and coffee on campus",
    lead: `${glance([
      [String(mac.length), link("#mac-hall", "places in Mac Hall")],
      ...tims.slice(0, 1).map((p): [string, string] => [p.floorId ? floorSay(levelOf(p)) : esc(whereIn(p)), `Tim Hortons${p.floorId ? `, ${esc(whereIn(p))}` : ""}`]),
      ...chains.slice(0, 1).map(([name, at]): [string, string] => [String(at.length), link("#chains", name)]),
      [String(ps.length - mac.length), link("#other", "places in other buildings")],
    ])}<p class="note">Tap a place to see it on the map, with its opening hours where known.</p>`,
    css: CSS,
    body: `<h2 id="mac-hall">Mac Hall</h2><p class="note">Two buildings: ${link(buildingPath("MH"), "MacEwan Hall (MH)")} and ${link(buildingPath("MSC"), "MacEwan Student Centre (MSC)")}.</p>
${floors.map(([level, at]) => `<h3>${level ? floorSay(level) : "Mac Hall"}</h3>${rows(at.map((p) => [onMap(p), "", [p.kind === "cafe" ? "Coffee, " : "", p.b, p.room ? ` ${p.room}` : ""].join("")]))}`).join("")}
<h2 id="chains">Chains with more than one place</h2>${rows(chains.map(([name, at]) => [esc(name), and(at.map((p) => onMap(p, whereIn(p)))), String(at.length)]))}
<h2 id="other">Other buildings</h2>${rows(others.filter(([, at]) => at.length).map(([where, at]) => [where, at.map((p) => `${onMap(p, plain(p))}, ${[p.floorId && onFloor(p), p.room && `room ${esc(p.room)}`, kind(p).toLowerCase()].filter(Boolean).join(", ")}`).join("<br>")]))}`,
    line: `${ps.length} food and coffee outlets by building and floor`, read: newest(sources.map((c) => c.read)), sources,
  };
}

/** Seats the university marks "Non Study Space / Short Use Only": listed, never counted as seats to study in. */
const brief = (p: Place) => /Short Use Only/.test(String(p.attrs?.NOTES));
const seatsOf = (p: Place) => (p.attrs?.CAPACITY != null ? Number(p.attrs.CAPACITY) : undefined);
const sum = (ps: Place[]) => ps.reduce((n, p) => n + (seatsOf(p) ?? 0), 0);
const n = (x: number) => x.toLocaleString("en-CA");
/** What a spot is, without the room its row says anyway: "Study area (ENG 122)", "Open Area. Non Study Space / Short Use Only". */
const what = (p: Place) => (p.name === "Unknown" ? "Study spot" : p.name.replace(` (${p.b} ${p.room})`, "").replace(". Non Study Space / Short Use Only", ""));

/** The spots of one floor, those of one kind in one row, each with its room and its seats. */
export const spotRows = (ps: Place[]) => rows(grouped(ps, (p) => `${what(p)}|${brief(p)}|${p.note ?? ""}`).map(([, same]) => {
  const one = same.length === 1, listed = same.filter((p) => seatsOf(p) !== undefined);
  const spots = same.map((p) => [p.room && `room ${p.room}`, !one && seatsOf(p) !== undefined && (p.room ? `(${count(seatsOf(p)!, "seat")})` : count(seatsOf(p)!, "seat"))].filter(Boolean).join(" ")).filter(Boolean).join(", ");
  const about = [one ? spots.replace("r", "R") : `${count(same.length, "spot")}${spots && `: ${spots}`}`, brief(same[0]) && "For short use, not a study space", same[0].note].filter(Boolean).join(". ");
  return [esc(what(same[0])), esc(about), listed.length ? count(sum(listed), "seat") : ""];
}));

export function studyPage(places: Places, all: Building[]): Page {
  const ps = places.places.filter((p) => p.kind === "study" && stated(p)), sources = credits(places, ps);
  const at = byName(all).map((b) => { const mine = ps.filter((p) => p.b === b.id); return { ...b, mine, seats: sum(mine.filter((p) => !brief(p))) }; }).filter((b) => b.mine.length);
  const top = [...at].sort((a, b) => b.seats - a.seats).slice(0, 5), say = (b: (typeof at)[number]) => `${b.name} (${b.id})`;
  /** The kinds of spot with the most seats: a classroom's 300 seats are not a lounge's. */
  const kinds = (b: (typeof at)[number]) => grouped(b.mine.filter((p) => !brief(p)), what).sort((x, y) => sum(y[1]) - sum(x[1])).slice(0, 2).map(([k]) => k).join(", ");
  const every = `${ps.length} study spots in ${at.length} UCalgary buildings.`;
  return {
    path: "/study/", title: `UCalgary study spots: seats and rooms in ${at.length} buildings`,
    description: fit(SAYS, ...[5, 4, 3, 2].map((k) => `${every} Most listed seats: ${top.slice(0, k).map((b) => `${b.name.length > 25 ? b.id : b.name} ${b.seats}`).join(", ")}.`), every),
    h1: "Study spots on campus",
    lead: `${glance([[String(ps.length), "study spots"], [String(at.length), "buildings"], [n(at.reduce((s, b) => s + b.seats, 0)), "listed seats"], [`${n(top[0].seats)} seats`, `Most listed: ${link(`#${top[0].id}`, top[0].id)}`]])}${mapLink({ b: "TFDL" }, "See how full the library is", "act")}`,
    css: CSS,
    body: `<h2>Most listed seats</h2>${rows(top.map((b) => [link(`#${b.id}`, say(b)), esc(kinds(b)), `${n(b.seats)} seats`]))}
<h2>All buildings</h2><p class="note">Seats include classrooms and food courts. Food court seats marked for short use are not counted, and some spots have no seat count.</p>
${at.map((b) => fold(say(b), [b.seats && `${n(b.seats)} seats`, count(b.mine.length, "spot")].filter(Boolean).join(", "),
    `${link(buildingPath(b.id), `Hours and rooms of ${b.name}`)}${grouped([...b.mine].sort((x, y) => b.floors.findIndex((f) => f.id === x.floorId) - b.floors.findIndex((f) => f.id === y.floorId)), levelOf).map(([level, of]) => `${level ? `<h3>${floorSay(level)}</h3>` : ""}${spotRows(of)}`).join("")}`, b.id)).join("")}`,
    line: `${ps.length} study spots by building, with floor, room and seats where listed`, read: newest(sources.map((c) => c.read)), sources,
  };
}
