// Everything photos and aerials show, of all the files in seen/, for the bakes and the tests.
import type { Item } from "../furniture.ts";
import type { Spot } from "./kinds.ts";
import { CENTRE, CENTRE_FURNITURE } from "./seen/centre.ts";
import { CHECKED, CHECKED_FURNITURE } from "./seen/checked.ts";
import { EAST, EAST_FURNITURE } from "./seen/east.ts";
import { ENGINEERING, ENGINEERING_FURNITURE } from "./seen/engineering.ts";
import { NORTH, NORTH_FURNITURE } from "./seen/north.ts";
import { NORTHEAST, NORTHEAST_FURNITURE } from "./seen/northeast.ts";
import { NORTHWEST, NORTHWEST_FURNITURE } from "./seen/northwest.ts";
import { OVAL, OVAL_FURNITURE } from "./seen/oval.ts";
import { QUAD, QUAD_FURNITURE } from "./seen/quad.ts";
import { ROOFS } from "./seen/roofs.ts";
import { SOUTH, SOUTH_FURNITURE } from "./seen/south.ts";
import { SOUTHEAST, SOUTHEAST_FURNITURE } from "./seen/southeast.ts";
import { SOUTHWEST, SOUTHWEST_FURNITURE } from "./seen/southwest.ts";
import { WEST, WEST_FURNITURE } from "./seen/west.ts";

/** Kinds of models/_details. */
export const SEEN: Spot[] = [...NORTH, ...CENTRE, ...SOUTH, ...WEST, ...NORTHWEST, ...ENGINEERING, ...NORTHEAST, ...OVAL, ...QUAD, ...EAST, ...SOUTHWEST, ...SOUTHEAST, ...CHECKED, ...ROOFS];
/** Kinds of models/_props. */
export const SEEN_FURNITURE: Item[] = [
  ...NORTH_FURNITURE, ...CENTRE_FURNITURE, ...SOUTH_FURNITURE, ...WEST_FURNITURE, ...NORTHWEST_FURNITURE, ...ENGINEERING_FURNITURE, ...NORTHEAST_FURNITURE, ...OVAL_FURNITURE, ...QUAD_FURNITURE, ...EAST_FURNITURE, ...SOUTHWEST_FURNITURE, ...SOUTHEAST_FURNITURE, ...CHECKED_FURNITURE,
];
