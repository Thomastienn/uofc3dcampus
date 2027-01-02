// What the City aerial of Sep 2026 shows of the ground in the east of the campus and OpenStreetMap lacks. World metres. Pure: patch.ts adds it.
import type { Point } from "../../../../../schema/floorplan";
import { worldToLatLon } from "../../../campus/model.ts";
import type { OsmGround } from "../osmGround.ts";

/** The strip between two rows of stalls: both its ends, and half its width (m). */
const strip = ([x0, z0]: Point, [x1, z1]: Point, half: number): Point[] => {
  const l = Math.hypot(x1 - x0, z1 - z0), nx = (-(z1 - z0) / l) * half, nz = ((x1 - x0) / l) * half;
  return [[x0 + nx, z0 + nz], [x1 + nx, z1 + nz], [x1 - nx, z1 - nz], [x0 - nx, z0 - nz]];
};
const disc = ([x, z]: Point, r: number): Point[] => Array.from({ length: 24 }, (_, k) => [x + r * Math.cos((k * Math.PI) / 12), z + r * Math.sin((k * Math.PI) / 12)]);

/** Ground of the east that OpenStreetMap lacks or has otherwise. A road or an island gets a kerb (kerb/paved.ts). */
const PATCHES: { kind: "road" | "island" | "pitch" | "site"; surface?: string; rings: Point[][] }[] = [
  // the court and work yard between Education, the Professional Faculties and Scurfield: one pavement, no lawn in its middle
  { kind: "road", surface: "concrete", rings: [[[264.9, 36.6], [269.5, 32.6], [274.8, 31.2], [288.5, 45], [291.5, 46.5], [295, 50], [297, 55], [297, 66], [294, 72], [288.5, 75], [281, 75], [276, 70], [272.5, 66], [271.6, 60], [270, 55.5], [265.6, 54.8], [258.7, 42.5]]] },
  { kind: "road", rings: [
    [[97, -357.3], [113.5, -357], [117.5, -359], [128, -364.3], [133, -360], [133, -344.5], [115, -343], [114.5, -336], [98, -336], [97, -350]], // the yard east of EEEL
    [[88, -300.5], [88, -304.5], [106, -308], [107, -306.5], [103.1, -302], [103.1, -296], [96.5, -296], [96, -300], [93.5, -302.3]], // two drives off Collegiate Boulevard, as wide as their crosswalks
    [[131, -313.5], [145, -316.5], [144, -311], [145.5, -302], [150, -292], [150, -288], [136.2, -290], [136, -305], [134, -310]],
    [[202.3, 163.5], [205.8, 169.2], [209.2, 175.4], [212.3, 180], [215, 185.4], [216.5, 189.6], [217.3, 193.8], [216.8, 199.2], [215, 204.2], [211.9, 208.5], [208.8, 211.5], [203, 214], [206, 200], [205, 185], [199, 168]], // the bus terminal's outer lane
    [[318.5, 239.6], [331, 233], [331.5, 238], [334.5, 244.3], [326.5, 249.5], [324, 244.8]], // the gates of the lot south of Collegiate Boulevard
  ] },
  { kind: "island", surface: "gravel", rings: [
    strip([232, -371], [153.2, -359.9], 1.3), // the planted strips between the rows of stalls: lot 22
    strip([203.8, -290], [169, -285.1], 1.1), strip([250, -292.2], [205, -290], 0.8), strip([249.8, -270.5], [211, -269.4], 0.9), strip([208.6, -268.8], [194.8, -266.5], 1), // lot 21
    strip([273.9, -289.8], [251, -291.5], 0.8), strip([271.5, -268.1], [250.3, -269.8], 1),
    strip([390.6, 232.3], [285, 291.4], 1.2), // lot 34
  ] },
  { kind: "island", rings: [
    strip([257.6, -71.9], [286.2, -20.5], 0.8), strip([272.8, -80.4], [301.4, -29.1], 0.8), // lot 28, concrete with the plug posts on it
    [[326.2, 239.6], [327.6, 239.1], [330.1, 244.7], [329.7, 246.2], [328.5, 246]], strip([125.4, 184.8], [129.4, 191.3], 0.7), // under the gates of two lots
  ] },
  // the Child Care Centre's yards: two round tracks, the mat under the climbing frames, sand and bare earth
  { kind: "pitch", surface: "asphalt", rings: [disc([405, -58.3], 5.9), disc([406.8, -46], 3.5), [[396.3, -22], [400, -15.3], [387, -8.6], [383.8, -15.5]]] },
  { kind: "site", rings: [[[387.5, -55.5], [396.5, -56], [399, -51], [399, -48.7], [391.5, -45.3], [386.6, -51]], [[403.8, -41.8], [409, -42.3], [414, -42], [415, -36], [414, -31.5], [406, -30.5], [404.3, -34]]] },
];
/** Ways the court above takes the place of (a walk through its middle, a stub of road), and its exits, of the same concrete. */
const COVERED = new Set(["way/1353551645", "way/605399024"]), EXITS = new Set(["way/119065208", "way/119065210"]);
export const overCourt = (lines: OsmGround["lines"]): OsmGround["lines"] =>
  lines.filter((l) => !COVERED.has(l.osm ?? "")).map((l) => (EXITS.has(l.osm ?? "") ? { ...l, tags: { ...l.tags, surface: "concrete" } } : l));
export const EAST: OsmGround["areas"] = PATCHES.flatMap(({ kind, surface, rings }) => rings.map((r) => ({ kind, rings: [[...r, r[0]].map(([x, z]) => worldToLatLon(x, z))], ...(surface && { tags: { surface } }) })));
/** No tree grows there: what the LiDAR of 2020 has is a bin or a climbing frame. */
export const EAST_FELLED: Point[][] = PATCHES.flatMap((p) => (p.kind === "island" ? [] : p.rings));
