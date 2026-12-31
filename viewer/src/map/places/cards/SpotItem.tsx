// A room, map place or building as a list row, with its kind's icon: search results, a route's start, pinned searches, Nearest.
import { ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { ArrowUpDown, Armchair, Banknote, Bed, Bike, Building2, Bus, ChartNoAxesColumn, Coffee, Construction, CupSoda, DoorClosed, DoorOpen, Drama, Droplet, Dumbbell, HeartPulse, Info, LampDesk, LockKeyhole, Microwave, Navigation, Palette, Route, ShoppingBag, SquareParking, Toilet, TrainFront, Trees, Trophy, Users, Utensils, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { openParts } from "../../../campus/facts/hours/dining";
import { hitAt, routeClock } from "../../../campus/facts/hours/spotHours";
import { unnamedSite } from "../../../campus/sites";
import { Disc, type Hue } from "../../../ui/card/Disc";
import { isSpot, spotName, type Hit, type PoiRef, type Spot } from "../../../ui/store";
import { OPENS } from "../places";
import { cutAway } from "./cutAway";

export const ICONS: Record<PoiRef["kind"], typeof Bus> = {
  stop: Bus, station: TrainFront, lot: SquareParking, loop: Route, art: Palette, sport: Trophy, water: Droplet, microwave: Microwave, locker: LockKeyhole, elevator: ArrowUpDown, here: Navigation, entrance: DoorOpen, count: ChartNoAxesColumn,
  food: Utensils, cafe: Coffee, shop: ShoppingBag, atm: Banknote, gym: Dumbbell, service: Info, club: Users, vending: CupSoda, study: LampDesk, residence: Bed, venue: Drama, emergency: HeartPulse, outdoor: Trees,
  door: DoorClosed, bench: Armchair, bike: Bike, closed: Construction,
};
/** A kind's hue: its map pin's (campus/tags.css, map/places/places.css), so a row and its pin read as one. */
export const HUES: Record<PoiRef["kind"], Hue> = {
  stop: "blue", station: "red", lot: "gray", loop: "orange", art: "purple", sport: "teal", water: "cyan", microwave: "orange", locker: "teal", elevator: "red", here: "blue", entrance: "gray", count: "gray",
  food: "orange", cafe: "orange", shop: "blue", atm: "green", gym: "teal", service: "purple", club: "pink", vending: "pink", study: "purple", residence: "red", venue: "pink", emergency: "red", outdoor: "green",
  door: "gray", bench: "green", bike: "teal", closed: "red",
};
/** Note, building, campus (if not the main one) and floor for a room; kind, stop number and routes for a map place. */
export const spotSub = (r: Spot) => ("kind" in r ? r.sub : [r.note, r.bName, unnamedSite(r.b, r.bName), `Floor ${r.level}`].filter(Boolean).join(" · "));
/** A washroom is a room whose note says so. */
export const isWashroom = (r: Spot) => !("kind" in r) && /washroom/i.test(r.note ?? "");
/** Open or closed at `at`, the state in its colour: "Open until 19:00", "Closed · opens Mon 07:00"; nothing when not known. */
export function OpenNow({ open, at }: { open: Parameters<typeof openParts>[0]; at: Date }) {
  const p = openParts(open, at);
  return p && <><span style={{ color: `var(--color-text-${p.open ? "green" : "red"})` }}>{p.state}</span>{p.when && `${p.open ? " " : " · "}${p.when}`}</>;
}

/** end: shown at the row's end, e.g. the walk there in minutes, else how far search says it is; status: before the subtitle, so a narrow row
 *  cuts the subtitle, not it, e.g. "Open until 19:00". label, sub: said instead of its name and spotSub. */
export const SpotItem = ({ r, onPick, end, status, label = spotName(r), sub = spotSub(r), ...rest }: { r: Spot; onPick: () => void; end?: ReactNode; status?: ReactNode; label?: string; sub?: string; "data-peek"?: "open" }) => {
  const [icon, hue]: [LucideIcon, Hue] = "kind" in r ? [ICONS[r.kind], HUES[r.kind]] : isWashroom(r) ? [Toilet, "purple"] : [DoorOpen, "gray"];
  const cut = "kind" in r && r.kind === "loop" ? { sub } : cutAway(sub); // a loop's own length is not how far it is
  return <ListItem {...rest} label={label} description={<Text type="supporting" color="secondary" maxLines={1}>{status}{status && cut.sub && " · "}{cut.sub}</Text>}
    startContent={<Disc icon={icon} hue={hue} />} endContent={end ?? (cut.away && <Text type="supporting" color="secondary" hasTabularNumbers>{cut.away}</Text>)} onClick={onPick} />;
};
/** Anything search lists: a room or place as above, or a building. hours: also say if one that people do not go to for its hours is open. why: the phrase it was guessed by. */
export function HitItem({ h, onPick, hours, why }: { h: Hit; onPick: () => void; hours?: boolean; why?: string }) {
  const at = routeClock(), open = hours || ("kind" in h && OPENS.has(h.kind)) ? hitAt(h, at) : null, status = open && open.state !== "unknown" && <OpenNow open={open} at={at} />;
  const line = [why && `For “${why}”`, isSpot(h) ? spotSub(h) : h.sub].filter(Boolean).join(" · ");
  if (isSpot(h)) return <SpotItem r={h} onPick={onPick} status={status} sub={line} />;
  const { sub, away } = cutAway(line);
  return <ListItem label={h.name} description={status ? <Text type="supporting" color="secondary" maxLines={1}>{status} · {sub}</Text> : sub} startContent={<Disc icon={Building2} />}
    endContent={away && <Text type="supporting" color="secondary" hasTabularNumbers>{away}</Text>} onClick={onPick} />;
}
