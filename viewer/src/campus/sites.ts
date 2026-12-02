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
