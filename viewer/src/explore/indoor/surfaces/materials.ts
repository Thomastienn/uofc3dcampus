// What the halls of each building are made of: walls, floor, ceiling and the tone of the light. PHOTO: seen in a photo of that
// building's inside, by kind and colour (docs/research/interiors.md). The others are a GUESS from the family, or from its classrooms.
import type { Family } from "./palette.ts";

export type Wall =
  | { kind: "brick"; a: string; b: string }
  | { kind: "block"; color: string; /** The paint over it, from the door heads up, and the stripe between. */ top?: string; stripe?: string }
  | { kind: "pebble" | "concrete" | "panel" | "boards"; color: string }
  | { kind: "paint"; color: string; /** The lower metre. */ dado?: string; rail?: string };
export type Floor =
  | { kind: "tile"; a: string; b: string; grout: string; /** To 3.6 m. */ n: number }
  | { kind: "terrazzo"; color: string; chips: string[]; strip: string }
  | { kind: "vinyl"; a: string; b: string }
  | { kind: "poured"; color: string };
export type Ceiling =
  | { kind: "slats"; a: string; b: string; gap: string }
  | { kind: "tiles"; color: string; joint: string; n: number }
  | { kind: "open"; /** Slab and pipes. */ color: string; duct: string }
  | { kind: "baffles"; color: string; fin: string }
  | { kind: "coffers" | "smooth"; color: string };
/** `light`: what the lamps' tone does to white. */
export interface Skin { wall: Wall; floor: Floor; ceiling: Ceiling; light?: string; paint?: string }

const WARM = "#fff5e4", COOL = "#e9f1fa";
const TILES: Ceiling = { kind: "tiles", color: "#f1f2ef", joint: "#aeb2b1", n: 6 };
const WAFFLE: Ceiling = { kind: "coffers", color: "#c9c8c3" };

const FAMILIES: Record<Family, Skin> = {
  brick: { wall: { kind: "brick", a: "#a3705a", b: "#b98b6e" }, floor: { kind: "terrazzo", color: "#c3b7a4", chips: ["#8d7a66", "#e6dccb", "#a5583f", "#6f6a62"], strip: "#9a7b45" }, ceiling: TILES },
  wood: { wall: { kind: "paint", color: "#f1ebdd", dado: "wood", rail: "#6b4a30" }, floor: { kind: "tile", a: "#bfa988", b: "#c8b494", grout: "#a58f70", n: 6 }, ceiling: { kind: "tiles", color: "#f1ece0", joint: "#b9ab95", n: 6 }, light: WARM },
  concrete: { wall: { kind: "concrete", color: "#b4b3ae" }, floor: { kind: "tile", a: "#a3a39f", b: "#aaaaa5", grout: "#83837f", n: 2 }, ceiling: WAFFLE },
  glass: { wall: { kind: "panel", color: "#f4f5f3" }, floor: { kind: "tile", a: "#cfd0cd", b: "#d6d7d4", grout: "#b3b5b3", n: 4 }, ceiling: { kind: "slats", a: "#dcc7a4", b: "#e8d7b9", gap: "#8d7a5e" } },
  lab: { wall: { kind: "paint", color: "#edf1f1", dado: "#bccbd0", rail: "accent" }, floor: { kind: "vinyl", a: "#a9b8bd", b: "#bccacd" }, ceiling: { ...TILES, n: 3 }, light: COOL },
};

const BUILDINGS: Record<string, Partial<Skin>> = {
  // PHOTO: grey-blue painted block, pale speckled floor, tile ceiling
  AB: { wall: { kind: "block", color: "#8590a6" }, floor: { kind: "vinyl", a: "#b9b6ad", b: "#c5c2b9" }, ceiling: TILES },
  // PHOTO: red brick over a green base round the atrium, pale stone floor
  AD: { wall: { kind: "brick", a: "#9c5040", b: "#b56a52" }, floor: { kind: "tile", a: "#d8d3c7", b: "#e2ddd2", grout: "#a8a295", n: 4 } },
  // Classrooms: white painted block, olive vinyl floor
  EDC: { wall: { kind: "block", color: "#e9e8dc" }, floor: { kind: "vinyl", a: "#a3a272", b: "#b4b283" }, ceiling: { ...TILES, n: 3 } },
  // PHOTO: white walls with a dark grey wood-grain band, blue-grey vinyl floor with pale bands, white ceiling
  EDT: { wall: { kind: "paint", color: "#eceae6", dado: "#63656a", rail: "#515358" }, floor: { kind: "vinyl", a: "#7f8798", b: "#8c94a4" }, ceiling: { kind: "smooth", color: "#f1f2f0" } },
  // PHOTO: concrete, lime green walls, pale floor, wood slats
  EEEL: { wall: { kind: "paint", color: "#b9c93a", dado: "#c4c3bc", rail: "#8e8d86" }, floor: { kind: "poured", color: "#d3d2cb" }, ceiling: { kind: "slats", a: "#c9a877", b: "#d8bb8d", gap: "#7a6446" }, paint: "#eef0e6" },
  // Classroom ENA 101: green walls
  ENA: { wall: { kind: "paint", color: "#dfe3d6", dado: "#7f9b84", rail: "#5d3a35" }, floor: { kind: "tile", a: "#8f938f", b: "#9a9e99", grout: "#737773", n: 6 } },
  // GUESS, to keep it apart from the blocks beside it
  ENB: { wall: { kind: "block", color: "#c3c4bd" }, floor: { kind: "poured", color: "#8f938c" } },
  // Classroom ENC 70: ground concrete with its stones showing
  ENC: { floor: { kind: "terrazzo", color: "#b3aea3", chips: ["#7d766b", "#d8d2c4", "#97806a", "#5e5c57"], strip: "#8d887c" }, ceiling: { kind: "open", color: "#c9cbc8", duct: "#e2e3e0" } },
  // Classrooms: maple walls, grey floor
  ENE: { wall: { kind: "boards", color: "#c48f57" }, floor: { kind: "poured", color: "#a9aaa6" }, ceiling: { kind: "smooth", color: "#e9e8e3" } },
  // PHOTO: yellow gallery walls, concrete columns, polished stony floor
  ENG: { wall: { kind: "paint", color: "#edc93d" }, floor: { kind: "terrazzo", color: "#a89c88", chips: ["#7b6f5d", "#cdc2ae", "#8d7f69", "#5f584c"], strip: "#8f846f" }, ceiling: { kind: "smooth", color: "#f1f1ec" }, paint: "#f2ecd2" },
  // PHOTO: orange-red brick outside the Gallagher Library, wood over its door. Classrooms: pale vinyl tiles
  ES: { wall: { kind: "brick", a: "#9d6551", b: "#b07d66" }, floor: { kind: "vinyl", a: "#c9c6ba", b: "#d8d5ca" }, ceiling: { ...TILES, n: 3 }, light: WARM },
  // PHOTO: grey block wall, bare dark ceiling with pale ducts, plain grey-brown floor
  ICT: { wall: { kind: "block", color: "#9b9c9a" }, floor: { kind: "poured", color: "#8d857c" }, ceiling: { kind: "open", color: "#33383a", duct: "#8f9694" }, light: COOL, paint: "#c9cbca" },
  // PHOTO: white atrium walls, red columns, dark floor. Ceiling from the classrooms
  KNB: { wall: { kind: "block", color: "#ebeae5", stripe: "#bd2a30" }, floor: { kind: "poured", color: "#4f5054" }, ceiling: { kind: "open", color: "#dcdcd6", duct: "#b9bdbd" } },
  // PHOTO (cafe seating): white tile ceiling, speckled grey floor. Its red feature wall is not carried to the halls
  KNA: { floor: { kind: "terrazzo", color: "#8c8d8b", chips: ["#6b6c6a", "#b4b5b2", "#7c7d7b", "#54555a"], strip: "#8c8d8b" }, ceiling: TILES },
  // PHOTO: olive columns, dark ribbed ceiling, bare yellowish floor. The brick is that of its outside
  MH: { wall: { kind: "brick", a: "#b3935f", b: "#c9aa75" }, floor: { kind: "poured", color: "#b7a37a" }, ceiling: { kind: "open", color: "#4a4335", duct: "#6b6350" }, light: WARM, paint: "#e3d9bb" },
  // PHOTO: a locker hall of tan-red brick, red-brown quarry tiles, wood ceiling with dark beams
  MS: { wall: { kind: "brick", a: "#976650", b: "#ab7a5f" }, floor: { kind: "tile", a: "#8c584a", b: "#9b6553", grout: "#6b5248", n: 18 }, ceiling: { kind: "slats", a: "#a97a48", b: "#b98a55", gap: "#3d2b1e" }, light: WARM },
  // PHOTO: dark split block, cream bands over it with a maroon line, cream glazed tiles
  MSC: { wall: { kind: "block", color: "#7f7a75", top: "#ead9b0", stripe: "#7c2b26" }, floor: { kind: "tile", a: "#e9e2d2", b: "#efe9db", grout: "#b9ae9a", n: 12 }, ceiling: TILES, light: WARM },
  // PHOTO: bare concrete with white fins, large pale tiles, white walls
  MT: { wall: { kind: "panel", color: "#f6f6f3" }, floor: { kind: "tile", a: "#d9d7d1", b: "#e0ded8", grout: "#bdbab3", n: 3 }, ceiling: { kind: "baffles", color: "#8f8f8a", fin: "#f0f1ef" } },
  // PHOTO: bare concrete walls and ceiling, polished pale concrete floor
  HNSC: { wall: { kind: "concrete", color: "#b8b3a9" }, floor: { kind: "poured", color: "#c3baab" }, ceiling: { kind: "smooth", color: "#b4afa5" } },
  // PHOTO (Quick Eats): grey terrazzo, pale wood wall
  MTH: { wall: { kind: "boards", color: "#d9c4a0" }, floor: { kind: "terrazzo", color: "#bcbab3", chips: ["#6e6d69", "#e5e3dc", "#96938b", "#45464a"], strip: "#bcbab3" }, ceiling: { kind: "slats", a: "#6f5138", b: "#7f5f43", gap: "#33261b" } },
  // Classrooms: grey-mauve walls with a dark teal band, dark speckled floor
  SB: { wall: { kind: "block", color: "#c9c1bd", top: "#d5cfcb", stripe: "#3f6b68" }, floor: { kind: "terrazzo", color: "#6f7472", chips: ["#4b504f", "#959b98", "#5c6361", "#a7aca9"], strip: "#6f7472" } },
  // PHOTO: dark slate crazy paving, pale concrete walls, cream ceiling
  RC: { wall: { kind: "concrete", color: "#bdb9ac" }, floor: { kind: "tile", a: "#474d5f", b: "#545a6b", grout: "#97968f", n: 6 }, ceiling: { kind: "smooth", color: "#e5e1d4" }, light: WARM },
  // PHOTO: white walls and round columns, white speckled floor, white ceiling tiles
  SA: { wall: { kind: "paint", color: "#f0f0ec" }, floor: { kind: "terrazzo", color: "#dddcd7", chips: ["#b9b8b3", "#f3f2ee", "#cbc9c3", "#9e9d99"], strip: "#dddcd7" }, ceiling: TILES },
  // PHOTO: the atrium: orange-yellow wood panels under white bands, red-brown quarry tiles. Ceiling not from the photo
  SH: { wall: { kind: "boards", color: "#c38a35" }, floor: { kind: "tile", a: "#7b4a3d", b: "#8a5647", grout: "#57403a", n: 18 } },
  // PHOTO: red-brown quarry tiles, white walls, white ceiling with round white ducts
  SS: { wall: { kind: "paint", color: "#eceae3" }, floor: { kind: "tile", a: "#743d2b", b: "#935640", grout: "#4a3a32", n: 18 }, ceiling: { kind: "open", color: "#e4e2db", duct: "#fbfaf5" } },
  // PHOTO: the lobby with the Zipper: rough grey walls of small stones, wood slats overhead, pale grey floor
  ST: { wall: { kind: "pebble", color: "#8b8780" }, floor: { kind: "poured", color: "#c3c1bb" }, ceiling: { kind: "slats", a: "#96693f", b: "#ab7c4e", gap: "#38261a" }, light: WARM },
  // PHOTO: pale metal tiles overhead, white walls
  TFDL: { floor: { kind: "tile", a: "#b9bcba", b: "#c2c5c3", grout: "#9da19f", n: 4 }, ceiling: { kind: "tiles", color: "#d3d8d9", joint: "#8d9698", n: 3 } },
  // PHOTO: oak boards, polished concrete, wood ribs under the bridges
  TI: { wall: { kind: "boards", color: "#c88f58" }, floor: { kind: "poured", color: "#aaa59c" }, ceiling: { kind: "slats", a: "#a5673f", b: "#b67850", gap: "#4a2d1c" } },
};

export const skin = (building: string, family: Family): Skin => ({ ...FAMILIES[family], ...BUILDINGS[building] });
