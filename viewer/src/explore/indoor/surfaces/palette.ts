// What tells one building's inside from the next: an accent colour, the materials of its halls (materials.ts) and its family, which
// sets the windows and door frames. Illustrative: the family follows the year and outside of the building (data/building_info.json,
// models/<CODE>), the accent only keeps neighbours apart.
import { skin } from "./materials.ts";

const RED = "#b82a38", OCHRE = "#a35a12", OLIVE = "#66711c", GREEN = "#2a7a4b", TEAL = "#17707c", BLUE = "#2b5fa8", PURPLE = "#7a4fa3", PLUM = "#a0336f";
const HUES = [RED, OCHRE, OLIVE, GREEN, TEAL, BLUE, PURPLE, PLUM];

export type Family = "brick" | "wood" | "concrete" | "glass" | "lab";

/** Buildings joined by a link (data/doors.json) never share an accent: palette.test.ts. */
const BUILDINGS: Record<string, [string, Family]> = {
  AB: [PLUM, "concrete"], AD: [RED, "brick"], BI: [OLIVE, "lab"], CCIT: [TEAL, "lab"], CDC: [OCHRE, "wood"],
  CHC: [OCHRE, "wood"], CHD: [TEAL, "wood"], CHE: [OLIVE, "wood"], CHF: [RED, "wood"], CHG: [BLUE, "wood"],
  EDC: [GREEN, "brick"], EDT: [OCHRE, "concrete"], EEEL: [GREEN, "glass"],
  ENA: [BLUE, "concrete"], ENB: [GREEN, "concrete"], ENC: [PURPLE, "concrete"], END: [OCHRE, "concrete"], ENE: [OLIVE, "concrete"], ENF: [TEAL, "lab"], ENG: [RED, "glass"],
  ES: [RED, "lab"], GR: [OLIVE, "brick"], HDL: [GREEN, "glass"], HMRB: [BLUE, "lab"], HNSC: [GREEN, "glass"], HP: [OCHRE, "concrete"], HSC: [RED, "lab"],
  ICT: [TEAL, "glass"], KNA: [GREEN, "brick"], KNB: [BLUE, "brick"], MEB: [OLIVE, "lab"], MFH: [PURPLE, "brick"], MH: [OLIVE, "wood"],
  MS: [BLUE, "concrete"], MSC: [RED, "wood"], MT: [OCHRE, "glass"], MTH: [TEAL, "glass"], OO: [OCHRE, "concrete"], PF: [BLUE, "brick"], PP: [OLIVE, "concrete"],
  RC: [GREEN, "wood"], RT: [BLUE, "brick"], SA: [TEAL, "brick"], SB: [PURPLE, "brick"], SH: [PURPLE, "wood"], SS: [GREEN, "concrete"], ST: [OCHRE, "wood"],
  TFDL: [TEAL, "glass"], TI: [PLUM, "glass"],
};

/** `a` with a share `t` of `b`, both "#rrggbb". */
export function mix(a: string, b: string, t: number) {
  const [p, q] = [a, b].map((c) => parseInt(c.slice(1), 16));
  return "#" + [16, 8, 0].map((s) => Math.round((p >> s & 255) * (1 - t) + (q >> s & 255) * t).toString(16).padStart(2, "0")).join("");
}

/** The accent of a building ("MS"), dark enough for white text on it. Signs, door heads and the you-are-here line share it. */
export function accent(building: string) {
  if (BUILDINGS[building]) return BUILDINGS[building][0];
  let n = 0;
  for (const c of building) n = (n * 31 + c.charCodeAt(0)) % 997;
  return HUES[n % HUES.length];
}

/** `head`: the top of a window, m. `width`: about how wide one is, m. `pier`: the wall between two. */
export interface Glazing { head: number; width: number; pier: number }
const STYLES: Record<Family, { paint: string; frame: string; glazing: Glazing }> = {
  brick: { paint: "#efe6d4", frame: "#4a3a30", glazing: { head: 2.5, width: 1.5, pier: 0.9 } },
  wood: { paint: "#f1ebdd", frame: "#6b4a30", glazing: { head: 2.7, width: 2.4, pier: 0.5 } },
  concrete: { paint: "#e6e6e0", frame: "#3a3f43", glazing: { head: 2.6, width: Infinity, pier: 0 } },
  glass: { paint: "#f4f5f3", frame: "#59646b", glazing: { head: 2.95, width: Infinity, pier: 0 } },
  lab: { paint: "#edf1f1", frame: "#46535c", glazing: { head: 2.7, width: 1.8, pier: 0.6 } },
};

/** The finishes of a building. The accent tints its paint a little, so two of one family still differ. */
export function look(building: string) {
  const family = BUILDINGS[building]?.[1] ?? "wood", style = STYLES[family], hue = accent(building), halls = skin(building, family);
  return { ...style, ...halls, family, accent: hue, paint: mix(halls.paint ?? style.paint, hue, 0.05), carpet: mix("#8d8a86", hue, 0.32) };
}
export type Look = ReturnType<typeof look>;
