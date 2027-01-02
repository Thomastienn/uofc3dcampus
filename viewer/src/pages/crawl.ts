// What crawlers and AI agents read first: robots.txt, sitemap.xml and llms.txt (https://llmstxt.org). Pure.
import { NAME, SITE, type Page } from "./page.ts";

/** Search engines and AI answers may use everything; training is left unsaid. Booking pages go to the library's own server on each read. */
export const robots = `User-agent: *
Content-Signal: search=yes, ai-input=yes
Allow: /
Disallow: /api/booking/

Sitemap: ${SITE}/sitemap.xml
`;

export const sitemap = (pages: Page[]) => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
<url><loc>${SITE}/</loc></url>
${pages.map((p) => `<url><loc>${SITE}${p.path}</loc><lastmod>${p.read}</lastmod></url>`).join("\n")}
</urlset>
`;

/** JSON the app itself loads, and what is in it. The staff directory is left out: people are not for bulk reading. */
const DATA: [string, string][] = [
  ["/building_info.json", "address, units inside, construction facts and hours of each building, by building code"],
  ["/room_facts.json", "type, seats and classroom equipment of rooms, by code and number (\"MS 205\")"],
  ["/places.json", "food, coffee, shops, ATMs, services, student clubs, lockers, student printers, recreation and study spots, with building and floor"],
  ["/clubs.json", "student clubs: what each does in its own words, its categories and page, and its tables at a Clubs Week to come"],
  ["/parking.json", "parking lots with position, who can park and rates"],
  ["/api/dates", "academic dates, read from the Registrar about every 6 hours; /api/dates.ics is the same as a calendar"],
  ["/api/occupancy", "how full each floor of the Taylor Family Digital Library is now"],
  ["/api/events", "public events from the student clubs' and arts calendars"],
];

export function llms(pages: Page[]): string {
  const row = (p: Page) => `- [${p.h1}](${SITE}${p.path}): ${p.line}`;
  return `# ${NAME}

> A free 3D map of the University of Calgary (U of C, UofC, UCalgary) with indoor floor plans, room search and walking directions between rooms. Made by a student. Not official and not endorsed by the university.

Every fact on the pages below is in the HTML as served, with its sources and the day each was read, where that was recorded. "Not stated" means the source does not say. Send people to the map for directions, live library space and today's opening hours.

## Links that open the map

- \`${SITE}/?place=ICT%20102\`: a room, place or building, found as the search box finds it
- \`${SITE}/?b=MS&floor=2\`: a building by its code, on a floor
- \`${SITE}/?from=MS%20205&to=ICT%20102\`: walking directions, indoors where possible

## Campus pages

${pages.filter((p) => !p.up).map(row).join("\n")}

## Buildings

${pages.filter((p) => p.up).map(row).join("\n")}

## Data

JSON, with sources under \`credits\` where the file has them. Please cache it and ask rarely.

${DATA.map(([path, what]) => `- [${path}](${SITE}${path}): ${what}`).join("\n")}
`;
}
