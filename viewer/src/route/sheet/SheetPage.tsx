// The page a host prints or sends, black on white whatever the app's theme: small in the panel, once more for the printer. Its sizes are in
// points of a Letter page as wide as its box (sheet.css), so both show the same page.
import { Accessibility, Building2, Car, DoorOpen, Elevator, Footprints, Info, LockKeyhole, LogIn, LogOut, MapPin, StairsArrowUpRight, TrainFront, type LucideIcon } from "lucide-react";
import { readOn } from "../../campus/facts/sources";
import { campusIso } from "../../campus/facts/hours/hours";
import { buildingOf, isSpot, spotName, ui, type BuildingRef, type Spot } from "../../ui/store";
import type { P } from "./map";
import { qr } from "./qr";
import type { Sheet, Way } from "./ways";
import { floorSay, type Turn } from "./words";
import "./sheet.css";

const START: Record<Way["from"], LucideIcon> = { station: TrainFront, lot: Car, door: DoorOpen };
const TURN: Record<Turn["kind"], LucideIcon> = { walk: Footprints, through: Building2, enter: LogIn, leave: LogOut, stair: StairsArrowUpRight, elevator: Elevator, arrive: MapPin, steps: StairsArrowUpRight, note: Info };
const at = ([x, y]: P) => ({ left: `${x * 100}%`, top: `${y * 100}%` });

/** None for a link too long for one. */
function Code({ link }: { link: string }) {
  const m = qr(link), n = (m?.length ?? 0) + 8; // the 4 squares of white round it
  return m && (
    <a className="sheet-code" href={link}>
      <svg viewBox={`-4 -4 ${n} ${n}`} shapeRendering="crispEdges" role="img" aria-label="Code that opens this place on the map">
        <path d={m.flatMap((r, y) => r.flatMap((on, x) => (on ? [`M${x} ${y}h1v1h-1z`] : []))).join("")} />
      </svg>
      Scan for the map
    </a>
  );
}

const Column = ({ w: { from, title, minutes, turns } }: { w: Way }) => {
  const Icon = START[from];
  return (
    <section>
      <h2><i className="sheet-dot"><Icon /></i>{`${minutes} min`}</h2>
      <p className="sheet-from">{`from ${title}`}</p>
      <ul>{turns.map(({ kind, text }) => { const Icon = TURN[kind]; return <li key={text}><Icon />{text}</li>; })}</ul>
    </section>
  );
};

/** title, when: the host's own words, on the page only. */
export function SheetPage({ to, sheet: { ways, map, missing }, title, when, stepFree, link }: { to: Spot | BuildingRef; sheet: Sheet; title: string; when: string; stepFree: boolean; link: string }) {
  const b = isSpot(to) ? buildingOf(to) : to.id, name = isSpot(to) ? spotName(to) : to.name;
  const address = b && ui.get().facts?.buildings[b]?.address;
  const where = isSpot(to) ? ("kind" in to ? to.sub : `${to.bName}, ${floorSay(to.level)}`) : address?.split(/, (?=[A-Z]{2,4} \d)/).find((a) => a.startsWith(`${b} `))?.slice(b!.length + 1) ?? address; // two buildings may share a record
  return (
    <article className="sheet-page">
      <header>
        <div>
          {(title || when) && <p className="sheet-event"><b>{title}</b>{when}</p>}
          <h1 data-long={name.length > 24 ? "very" : name.length > 11 || undefined}>{name}</h1>
          {where && <p className="sheet-where">{where}</p>}
          <p>University of Calgary</p>
        </div>
        <Code link={link} />
      </header>
      {map && <div className="sheet-map" role="img" aria-label={`Map of the ways to ${name}, north up`}>
        <div>
          <img src={map.src} alt="" />
          {map.from.map((p, i) => { const Icon = START[ways[i].from]; return <i key={ways[i].from} className="sheet-dot" style={at(p)}><Icon /></i>; })}
          <span className="sheet-here" style={at(map.to)} />
          {map.label && <b className="sheet-label" style={at(map.label)}>{name}</b>}
        </div>
        <span className="sheet-north">N</span>
      </div>}
      <div className="sheet-ways">{ways.map((w) => <Column key={w.from} w={w} />)}</div>
      <ul className="sheet-notes">
        {!!missing.length && <li><Info />{`No way found from ${missing.join(" or ")}.`}</li>}
        {stepFree && <li><Accessibility />Step-free: these ways avoid all mapped stairs.</li>}
        <li><LockKeyhole />Doors may be locked in the evening and on weekends.</li>
      </ul>
      <footer>{`Made ${readOn(campusIso(new Date()).slice(0, 10)).replace("read ", "")} with U of C Campus Map, not by the university. Paths © OpenStreetMap contributors.`}</footer>
    </article>
  );
}
