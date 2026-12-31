// The icon of an OpenStreetMap element, by the tag that says what it is: a map place's own where the app has such places, so an icon means one thing.
import { Building2, Car, Cctv, Fence, Footprints, MapPin, Toilet, type LucideIcon } from "lucide-react";
import { HUES, ICONS } from "../map/places/cards/SpotItem";
import type { Hue } from "../ui/card/Disc";
import { mapPlace, says } from "./words";

const OTHERS: [RegExp, LucideIcon, Hue?][] = [
  [/=toilets$/, Toilet, "purple"], [/=(footway|path|pedestrian|crossing|steps)$/, Footprints], [/^highway=/, Car], [/^(building|indoor)/, Building2], [/^barrier=/, Fence], [/=surveillance$/, Cctv],
];

export function look(tags: Record<string, string>): { icon: LucideIcon; hue?: Hue } {
  const tag = says(tags), place = mapPlace(tags), other = OTHERS.find(([is]) => is.test(tag));
  return place ? { icon: ICONS[place], hue: HUES[place] } : { icon: other?.[1] ?? MapPin, hue: other?.[2] };
}
