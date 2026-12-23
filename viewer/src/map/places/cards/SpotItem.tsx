// A room, map place or building as a list row, with its kind's icon: search results, a route's start, pinned searches, Nearest.
import { ListItem } from "@astryxdesign/core/List";
import { Armchair, Banknote, Bed, Bike, Building2, Bus, ChartNoAxesColumn, Coffee, CupSoda, DoorClosed, DoorOpen, Drama, Droplet, Dumbbell, HeartPulse, Info, LampDesk, Microwave, Navigation, Palette, Route, ShoppingBag, SquareParking, TrainFront, Trees, Trophy, Utensils, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { unnamedSite } from "../../../campus/sites";
import { Disc, type Hue } from "../../../ui/card/Disc";
import { isSpot, spotName, type Hit, type PoiRef, type Spot } from "../../../ui/store";

export const ICONS: Record<PoiRef["kind"], typeof Bus> = {
  stop: Bus, station: TrainFront, lot: SquareParking, loop: Route, art: Palette, sport: Trophy, water: Droplet, microwave: Microwave, here: Navigation, entrance: DoorOpen, count: ChartNoAxesColumn,
  food: Utensils, cafe: Coffee, shop: ShoppingBag, atm: Banknote, gym: Dumbbell, service: Info, vending: CupSoda, study: LampDesk, residence: Bed, venue: Drama, emergency: HeartPulse, outdoor: Trees,
  door: DoorClosed, bench: Armchair, bike: Bike,
};
/** A kind's hue: its map pin's (campus/tags.css, map/places/places.css), so a row and its pin read as one. */
export const HUES: Record<PoiRef["kind"], Hue> = {
  stop: "blue", station: "red", lot: "gray", loop: "orange", art: "purple", sport: "teal", water: "cyan", microwave: "orange", here: "blue", entrance: "gray", count: "gray",
  food: "orange", cafe: "orange", shop: "blue", atm: "green", gym: "teal", service: "purple", vending: "pink", study: "purple", residence: "red", venue: "pink", emergency: "red", outdoor: "green",
  door: "gray", bench: "green", bike: "teal",
};
/** Note, building, campus (if not the main one) and floor for a room; kind, stop number and routes for a map place. */
export const spotSub = (r: Spot) => ("kind" in r ? r.sub : [r.note, r.bName, unnamedSite(r.b, r.bName), `Floor ${r.level}`].filter(Boolean).join(" · "));
/** end: shown at the row's end, e.g. the walk there in minutes; status: before the subtitle, so a narrow row cuts the subtitle, not it, e.g. "Open until 19:00". */
export const SpotItem = ({ r, onPick, end, status }: { r: Spot; onPick: () => void; end?: ReactNode; status?: string | null }) => {
  const [icon, hue]: [LucideIcon, Hue] = "kind" in r ? [ICONS[r.kind], HUES[r.kind]] : [DoorOpen, "gray"];
  return <ListItem label={spotName(r)} description={status ? `${status} · ${spotSub(r)}` : spotSub(r)} startContent={<Disc icon={icon} hue={hue} />} endContent={end} onClick={onPick} />;
};
/** Anything search lists: a room or place as above, or a building. */
export const HitItem = ({ h, onPick }: { h: Hit; onPick: () => void }) =>
  isSpot(h) ? <SpotItem r={h} onPick={onPick} /> : <ListItem label={h.name} description={h.sub} startContent={<Disc icon={Building2} />} onClick={onPick} />;
