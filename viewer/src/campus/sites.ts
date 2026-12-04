// Which campus a building away from the main one is on, so a search result says where it is. Pure.

const SITES: Record<string, string> = Object.fromEntries(Object.entries({
  "Foothills campus": "HSC HMRB HRIC CWPH",
  "Spy Hill campus": "CSB GA HDL QB VSRS",
  "Downtown campus": "DTC",
  "Rothney Observatory": "RAOIC RAOL",
}).flatMap(([site, codes]) => codes.split(" ").map((b) => [b, site])));

/** The campus of building b; undefined on the main campus. */
export const siteOf = (b: string | null): string | undefined => SITES[b ?? ""];

/** siteOf, unless the building's name already says it ("Downtown Campus", "Spy Hill Garage"). */
export function unnamedSite(b: string, name: string) {
  const site = siteOf(b);
  return site && !name.includes(site.split(" ")[0]) ? site : undefined;
}

export const MAIN = "Main campus";
/** Campuses the map can jump to (Settings), the main one first. */
export const CAMPUSES = [MAIN, ...new Set(Object.values(SITES))];

/** The middle of points (world metres) and the farthest one's distance from it. */
export function around(ps: [number, number][]) {
  const x = ps.reduce((s, p) => s + p[0], 0) / ps.length, z = ps.reduce((s, p) => s + p[1], 0) / ps.length;
  return { x, z, r: Math.max(...ps.map((p) => Math.hypot(p[0] - x, p[1] - z))) };
}
