// What the City aerial of Sep 2026 shows on roofs that no zone had read, less what the buildings' own models draw. Each building's reading and lean:
// models/_details/refpack/roofs.md.
import type { DetailKind, Spot } from "../kinds.ts";

const spots = (kind: DetailKind, dir: number, ...at: [number, number][]): Spot[] => at.map((p) => ({ kind, at: p, dir }));

export const ROOFS: Spot[] = [
  // Heating Plant: pale intake hoods along the walls of the boiler hall and of the south block, single boxes between them
  ...spots("roof_box", 90, [-638.5, 321], [-638.2, 328.4], [-638.2, 336.1], [-622.9, 350.8], [-622.9, 358.8], [-622.9, 366.5]),
  ...spots("roof_box", 270, [-602, 320.8], [-601.9, 328.4], [-594.5, 366.3]),
  ...spots("roof_box", 0, [-612.5, 318.4], [-604.7, 318.4], [-613.6, 333.2], [-613.9, 337.3], [-619.2, 358.5], [-622, 353.9], [-616.6, 369.2], [-619, 342]),
  ...spots("roof_fan", 0, [-619.2, 350.8], [-613.5, 341.7]),
  ...spots("roof_unit", 90, [-604, 359.6]),
  ...spots("roof_gooseneck", 0, [-605.9, 332.8]),
  ...spots("roof_vent", 0, [-613.8, 358.9], [-606.4, 359], [-608.2, 355.5]),
  // Crowsnest Hall: slanted unit, stack and vent on the north wing; stack, vents and the duct's west end on the south wing; unit and box on the link
  ...spots("roof_unit", 55, [-320.2, -150]),
  ...spots("roof_fan", 0, [-341.8, -148.2], [-341.6, -118.6]),
  ...spots("roof_vent", 0, [-348.9, -151], [-346.7, -119.1]),
  ...spots("roof_duct", 90, [-371.2, -117.2]),
  ...spots("roof_unit", 90, [-355.4, -137.3]),
  ...spots("roof_box", 0, [-353.6, -142.7]),
  // International House: the low middle roof. Dining Centre: two vents at the edges
  ...spots("roof_fan", 0, [-201.9, 201.5]),
  ...spots("roof_gooseneck", 0, [-202.7, 213.3]),
  ...spots("roof_vent", 0, [-204.4, 212.5], [-216.6, 229.4], [-220.7, 252.3]),
  // Yamnuska Hall: the hood where the link meets the south wing. Kananaskis and Rundle Halls: a vent each on the middle roof
  ...spots("roof_gooseneck", 0, [-502.7, 341]),
  ...spots("roof_vent", 0, [-333.3, 301.8], [-199.7, 337.9]),
  // Taylor Family Kinesiology Building: fan on the west part, the three tall vents its model leaves out of the row
  ...spots("roof_fan", 0, [-268.1, -149.9]),
  ...spots("roof_vent", 0, [-260.5, -147.6], [-256.8, -147.5], [-251.9, -147.5]),
  // Hunter Student Commons: white ducts under the steel grid, three of them down to the oval skylights
  ...spots("roof_duct", 240, [58.8, -0.9]),
  ...spots("roof_duct", 155, [53.5, 19]),
  ...spots("roof_duct", 267, [71.2, -9]),
  ...spots("roof_duct", 223, [79, -12]),
  // Craigie Hall C: boxes in the trough between its two roofs
  ...spots("roof_box", 150, [57.4, 142.7], [64.5, 143.3]),
  // EEEL: the low roof between the penthouses
  ...spots("roof_vent", 0, [53.6, -344.2], [57, -343.1]),
];
