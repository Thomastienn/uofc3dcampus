// A room, map place or building as a list row, with its kind's icon: search results, a route's start, pinned searches, Nearest.
import { HStack } from "@astryxdesign/core/HStack";
import { ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { ArrowUpDown, Armchair, Banknote, Bed, Bike, Building2, Bus, ChartNoAxesColumn, Coffee, Construction, CupSoda, DoorClosed, DoorOpen, Drama, Droplet, Dumbbell, HeartPulse, Info, LampDesk, LockKeyhole, Microwave, Navigation, Palette, Printer, Route, ShoppingBag, SquareParking, Toilet, TrainFront, Trees, Trophy, Users, Utensils, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { openParts } from "../../../campus/facts/hours/dining";
import { hitAt, routeClock } from "../../../campus/facts/hours/spotHours";
import { Disc, type Hue } from "../../../ui/card/Disc";
import { isSpot, spotName, type Hit, type PoiRef, type Spot } from "../../../ui/store";
import { OPENS } from "../places";
import { cutAway } from "./cutAway";
import { hoursSay, iconSays, isWashroom, rowLine, spotSub } from "./rowLine";

export const ICONS: Record<PoiRef["kind"], typeof Bus> = {
  stop: Bus, station: TrainFront, lot: SquareParking, loop: Route, art: Palette, sport: Trophy, water: Droplet, microwave: Microwave, locker: LockKeyhole, printer: Printer, elevator: ArrowUpDown, here: Navigation, entrance: DoorOpen, count: ChartNoAxesColumn,
  food: Utensils, cafe: Coffee, shop: ShoppingBag, atm: Banknote, gym: Dumbbell, service: Info, club: Users, vending: CupSoda, study: LampDesk, residence: Bed, venue: Drama, emergency: HeartPulse, outdoor: Trees,
  door: DoorClosed, bench: Armchair, bike: Bike, closed: Construction,
};
/** A kind's hue: its map pin's (campus/tags.css, map/places/places.css), so a row and its pin read as one. */
export const HUES: Record<PoiRef["kind"], Hue> = {
  stop: "blue", station: "red", lot: "gray", loop: "orange", art: "purple", sport: "teal", water: "cyan", microwave: "orange", locker: "teal", printer: "blue", elevator: "red", here: "blue", entrance: "gray", count: "gray",
  food: "orange", cafe: "orange", shop: "blue", atm: "green", gym: "teal", service: "purple", club: "pink", vending: "pink", study: "purple", residence: "red", venue: "pink", emergency: "red", outdoor: "green",
  door: "gray", bench: "green", bike: "teal", closed: "red",
};
export { spotSub };
const iconOf = (r: Spot): [LucideIcon, Hue] => ("kind" in r ? [ICONS[r.kind], HUES[r.kind]] : isWashroom(r) ? [Toilet, "purple"] : [DoorOpen, "gray"]);
/** Whether these rows all have one icon, so the list is of one kind. */
export const oneIcon = (rs: Spot[]) => new Set(rs.map((r) => iconOf(r)[0])).size < 2;
/** Open or closed at `at`, the state in its colour: "Open until 19:00", "Closed · opens Mon 07:00"; nothing when not known. */
export function OpenNow({ open, at }: { open: Parameters<typeof openParts>[0]; at: Date }) {
  const p = openParts(open, at);
  return p && <><span style={{ color: `var(--color-text-${p.open ? "green" : "red"})` }}>{p.state}</span>{p.when && `${p.open ? " " : " · "}${p.when}`}</>;
}

/** A row's second line, "Open until 20:00 · TFDL floor 01": the state is its only colour, first so that a list is scanned down it. */
export const Line = ({ sub, hours: h }: ReturnType<typeof rowLine>) => (sub || h) && (
  <Text type="supporting" color="secondary" maxLines={2} hasTabularNumbers>{h && <><span style={{ color: `var(--color-text-${h.tone})` }}>{h.say}</span>{h.when}</>}{h && sub && " · "}{sub}</Text>
);

/** A row's name and, at the end of its line, how far it is: the line under it keeps the row's whole width, so its floor is not cut. */
const titled = (name: string, away: string | undefined) => (away ? (
  <HStack gap={2} justify="between" vAlign="center"><Text maxLines={2}>{name}</Text><Text type="supporting" color="secondary" hasTabularNumbers textWrap="nowrap">{away}</Text></HStack>
) : name);

export const SpotDisc = ({ r }: { r: Spot }) => { const [icon, hue] = iconOf(r); return <Disc icon={icon} hue={hue} />; };
/** end: shown at the row's end, e.g. the walk there in minutes, else how far search says it is. label: said instead of its name. open: its hours at `at`.
 *  sub: said instead of rowLine.ts's line. inside: also without its icon, which its building's row has. listed, first: see rowLine. */
export const SpotItem = ({ r, onPick, end, label = spotName(r), sub, open, at, listed, inside, first, ...rest }: { r: Spot; onPick: () => void; end?: ReactNode; label?: string; sub?: string; "data-peek"?: "open" } & Parameters<typeof rowLine>[1]) => {
  const said = sub ?? spotSub(r), cut = "kind" in r && r.kind === "loop" ? { sub: said } : cutAway(said); // a loop's own length is not how far it is
  const line = sub === undefined && rowLine(r, { open, at, inside, listed, first }), kind = line && line.sub !== iconSays(r) && iconSays(r);
  return <ListItem {...rest} label={titled(label, end ? undefined : cut.away)} description={<Line {...(line || { sub: cut.sub })} />}
    startContent={!inside && <><SpotDisc r={r} />{kind && <VisuallyHidden>{kind}</VisuallyHidden>}</>} endContent={end} onClick={onPick} />;
};
/** Anything search lists: a room or place as above, or a building. hours: also say if one that people do not go to for its hours is open. why: the phrase it was guessed by. */
export function HitItem({ h, onPick, hours, why }: { h: Hit; onPick: () => void; hours?: boolean; why?: string }) {
  const at = routeClock(), open = hours || ("kind" in h && OPENS.has(h.kind)) ? hitAt(h, at) : undefined, first = why && `For “${why}”`;
  if (isSpot(h)) return <SpotItem r={h} onPick={onPick} open={open} at={at} first={first} />;
  const { sub, away } = cutAway(h.sub), said = open && hoursSay({ ...open, building: false }, at); // the row is the building
  return <ListItem label={titled(h.name, away)} description={<Line sub={[first, sub].filter(Boolean).join(" · ")} hours={said ?? undefined} />} startContent={<Disc icon={Building2} />} onClick={onPick} />;
}
