// The operators' public GBFS feeds for shared e-scooters and e-bikes in Calgary, which the City lists as permitted operators
// (calgary.ca/bike-walk-roll/electric-scooters.html). Read by the Worker's /api/scooters (read.ts), credited in Settings.
import type { Credit } from "../map/places/amenities.ts";

export type Operator = "lime" | "bird";
export interface Feed {
  op: Operator;
  name: string;
  /** free_bike_status and vehicle_types, as the feed's own gbfs.json lists them (checked 2026-12-15). */
  bikes: string;
  types: string;
  /** The operator's site, where the card sends the visitor to unlock. */
  site: string;
  /** Its markers' colour, also in the Map key. */
  color: string;
  credit: Credit;
}

export const FEEDS: Feed[] = [
  {
    op: "lime", name: "Lime",
    bikes: "https://data.lime.bike/api/partners/v2/gbfs/calgary/free_bike_status",
    types: "https://data.lime.bike/api/partners/v2/gbfs/calgary/vehicle_types",
    site: "https://www.li.me/",
    color: "var(--color-icon-green)",
    credit: { what: "Shared scooters and e-bikes: Lime", source: "Lime Calgary GBFS feed (Lime public GBFS terms)", url: "https://li.me/legal/public-gbfs-terms" },
  },
  {
    op: "bird", name: "Bird",
    bikes: "https://mds.bird.co/gbfs/v2/public/calgary/free_bike_status.json",
    types: "https://mds.bird.co/gbfs/v2/public/calgary/vehicle_types.json",
    site: "https://www.bird.co/",
    color: "var(--color-icon-blue)",
    credit: { what: "Shared scooters and e-bikes: Bird", source: "Bird Calgary GBFS feed (Bird GBFS data licence agreement)", url: "https://web.archive.org/web/20260516143232/https://www.bird.co/gbfs-data-license-agreement/" },
  },
];

/** Main campus centre. Its farthest building centre is about 0.55 km away; 1 km adds about a five minute walk past the
 *  edge: a scooter further off is not one to walk to from campus. */
export const CENTRE: [lat: number, lon: number] = [51.0776, -114.13];
export const RADIUS_M = 1000;
/** A feed whose last_updated is older than this is not shown (its ttl is 60 s). */
export const STALE_S = 300;
/** A vehicle that last reported longer ago than this is not shown: Bird's Miami feed lists scooters unheard of for months. */
export const LOST_S = 1800;
/** How long the Worker keeps vehicle_types: they name the kinds, and change with the fleet, not by the minute. */
export const TYPES_MS = 3600e3;
