// The plain pages for search engines, AI agents and people without WebGL: one page's shape and its HTML. bake/pages.ts writes
// them to dist/ after vite build. No scripts, and every fact is in the HTML as served. Pure.
import type { Credit } from "../map/places/amenities.ts";

export const SITE = "https://uofcmap.com";
export const NAME = "UofC Map (unofficial)";
/** The picture of a building, residence or artwork by its code (scripts/share-pics.ts). */
export const picture = (code: string) => `${SITE}/share/${code}.jpg`;

/** path: "/buildings/ms/". body: HTML under the h1. line: the page in one line, for llms.txt. read: the day its newest source was
 *  read, YYYY-MM-DD. up: the page above it. pic: its picture, for the page and for chats. about: schema.org facts of what the page is about. */
export interface Page {
  path: string; title: string; description: string; h1: string; body: string; line: string; read: string;
  up?: { path: string; name: string }; pic?: string; about?: object; sources: Credit[];
}

const ENTITY: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
export const esc = (s: unknown) => String(s).replace(/[&<>"]/g, (c) => ENTITY[c]);
export const link = (href: string, text: string) => `<a href="${esc(href)}">${esc(text)}</a>`;
/** A link into the app: it opens the 3D map, which says nothing a crawler needs beyond the home page. */
export const mapLink = (q: Record<string, string>, text: string, cls = "") => `<a rel="nofollow"${cls && ` class="${cls}"`} href="${esc(`/?${new URLSearchParams(q)}`)}">${esc(text)}</a>`;
export const table = (heads: string[], rows: string[][]) =>
  `<div class="wide"><table><thead><tr>${heads.map((h) => `<th scope="col">${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
export const day = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-CA", { timeZone: "UTC", year: "numeric", month: "long", day: "numeric" });

const NAV = [["/buildings/", "Buildings"], ["/food/", "Food"], ["/study/", "Study spots"], ["/parking/", "Parking"], ["/dates/", "Dates"]];

const CSS = `:root{color-scheme:light dark;--bg:#fff;--ink:#000;--soft:#474747;--line:#00000024;--fill:#f1f1f1;--link:#a02f00;--act:#c2410c}
@media(prefers-color-scheme:dark){:root{--bg:#1b1b1b;--ink:#f3f3f3;--soft:#bdbdbd;--line:#ffffff2e;--fill:#2a2a2a;--link:#ffa07a}}
*{box-sizing:border-box}body{margin:0 auto;max-width:56rem;padding:1rem;background:var(--bg);color:var(--ink);font:400 1rem/1.5 Figtree,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;overflow-wrap:break-word}
a{color:var(--link);text-underline-offset:.15em}:focus-visible{outline:2px solid var(--act);outline-offset:2px}
header{display:flex;flex-wrap:wrap;gap:0 1rem;border-bottom:1px solid var(--line)}header a{display:flex;align-items:center;min-height:2.75rem;color:var(--soft);text-decoration:none}header a:hover{text-decoration:underline}header a:first-child{color:var(--ink);font-weight:600}header [aria-current]{color:var(--ink);text-decoration:underline}
h1{margin:1.5rem 0 .5rem;font-size:1.625rem;line-height:1.25;text-wrap:balance}h2{margin:2rem 0 .5rem;font-size:1.25rem}h3{margin:1.25rem 0 .25rem;font-size:1.0625rem}
img{display:block;width:100%;max-width:40rem;height:auto;margin:.75rem 0;border-radius:.75rem}p,ul,dl{max-width:70ch;margin:.5rem 0}ul{padding-left:1.25rem}.act{display:inline-flex;align-items:center;min-height:2.75rem;margin:.5rem 0;padding:0 1rem;border-radius:.625rem;background:var(--act);color:#fff;font-weight:600;text-decoration:none}
dl{display:grid;grid-template-columns:minmax(7rem,auto) 1fr;gap:.25rem 1rem}dt{color:var(--soft)}dd{margin:0}
.wide{overflow-x:auto}table{border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums}th,td{padding:.5rem .75rem .5rem 0;border-bottom:1px solid var(--line);text-align:left;vertical-align:top}th{color:var(--soft);font-weight:600}
:target{background:var(--fill)}footer,.note{color:var(--soft);font-size:.875rem}footer{margin-top:2.5rem;padding-top:.5rem;border-top:1px solid var(--line)}`;

/** JSON inside a script tag: "<" escaped, so no data can close it. */
const ld = (o: object) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`;

const crumbs = (p: Page) => ({
  "@context": "https://schema.org", "@type": "BreadcrumbList",
  itemListElement: [{ path: "/", name: "Map" }, ...(p.up ? [p.up] : []), { path: p.path, name: p.h1 }]
    .map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: SITE + c.path })),
});

const source = (c: Credit) => `<li>${esc(c.what)}: ${link(c.url, c.source)}${c.read ? `, read ${day(c.read)}` : ", read date not recorded"}</li>`;

export function html(p: Page): string {
  const url = SITE + p.path;
  return `<!doctype html>
<html lang="en-CA">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.description)}">
<link rel="canonical" href="${url}">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
<meta property="og:type" content="article">
<meta property="og:site_name" content="${NAME}">
<meta property="og:title" content="${esc(p.title)}">
<meta property="og:description" content="${esc(p.description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${p.pic ?? `${SITE}/og.jpg`}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
${ld(crumbs(p))}${p.about ? `\n${ld({ "@context": "https://schema.org", ...p.about })}` : ""}
<style>${CSS}</style>
</head>
<body>
<header>${link("/", NAME)}${NAV.map(([href, text]) => `<a href="${href}"${href === p.path ? ' aria-current="page"' : ""}>${text}</a>`).join("")}</header>
<main>
<h1>${esc(p.h1)}</h1>
${p.pic ? `<img src="${esc(new URL(p.pic).pathname)}" width="1200" height="630" alt="${esc(p.h1)} from above, in 3D">` : ""}
${p.body}
<h2>Sources</h2>
<ul>${p.sources.map(source).join("")}</ul>
</main>
<footer><p>Student-made project. Not official, not affiliated with or endorsed by the University of Calgary. Check the source before you rely on a fact.</p></footer>
</body>
</html>
`;
}
