// The plain pages for search engines, AI agents and people without WebGL: one page's shape and its HTML. bake/pages.ts writes
// them to dist/ after vite build. No scripts, and every fact is in the HTML as served. Pure.
import type { Credit } from "../map/places/amenities.ts";

export const SITE = "https://uofcmap.com";
export const NAME = "UofC Map (unofficial)";
export const count = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
/** The picture of a building, residence or artwork by its code (scripts/share-pics.ts). */
export const picture = (code: string) => `${SITE}/share/${code}.jpg`;

/** path: "/buildings/ms/". title, description: what a search result shows, cut past TITLE and SAYS characters: the words people search first, then
 *  the answer itself, not what the page has. lead: HTML right under the h1, the answer as tiles (glance) and the one button. body: HTML after the picture.
 *  css: rules only this page needs. line: the page in one line, for llms.txt. read: the day its newest source was
 *  read, YYYY-MM-DD. up: the page above it. pic: its picture, for the page and for chats. about: schema.org facts of what the page is about. */
export interface Page {
  path: string; title: string; description: string; h1: string; lead: string; body: string; css?: string; line: string; read: string;
  up?: { path: string; name: string }; pic?: string; about?: object; sources: Credit[];
}

export const TITLE = 60, SAYS = 155;
/** The first of these that a search result shows whole, fullest first; the last one if none fits. */
export const fit = (max: number, ...texts: string[]) => texts.find((t) => t.length <= max) ?? texts.at(-1)!;

const ENTITY: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" };
export const esc = (s: unknown) => String(s).replace(/[&<>"]/g, (c) => ENTITY[c]);
export const link = (href: string, text: string) => `<a href="${esc(href)}">${esc(text)}</a>`;
/** A link into the app: it opens the 3D map, which says nothing a crawler needs beyond the home page. */
export const mapLink = (q: Record<string, string>, text: string, cls = "") => `<a rel="nofollow"${cls && ` class="${cls}"`} href="${esc(`/?${new URLSearchParams(q)}`)}">${esc(text)}</a>`;
/** A part that opens on a tap: its name, a few words on what is in it, and the HTML. A search engine reads it closed too. id: for links to it, on what is inside, since a browser opens a fold only for a link to something in it. */
export const fold = (name: string, what: string, body: string, id = "") => `<details class="fold"><summary><span>${esc(name)}</span><small>${esc(what)}</small></summary>${id ? `<div id="${esc(id)}">${body}</div>` : body}</details>`;
/** Pills that jump to parts of the page. */
export const jump = (label: string, to: [href: string, text: string][]) => `<nav class="jump" aria-label="${esc(label)}">${to.map(([href, text]) => link(href, text)).join("")}</nav>`;
/** Tiles read in one look: a short fact in big type and what it is under it. Each is HTML; a link in the second makes the whole tile one. */
export const glance = (facts: [big: string, small: string][]) => (facts.length ? `<ul class="glance">${facts.map(([big, small]) => `<li><b>${big}</b><span>${small}</span></li>`).join("")}</ul>` : "");
/** Rows of one line each: a name, what is said of it, and one short thing at the right. Each cell is HTML. */
export const rows = (rs: [name: string, about: string, end?: string][]) => `<ul class="rows">${rs.map(([name, about, end]) => `<li><b>${name}</b><span>${about}</span>${end ? `<i>${end}</i>` : ""}</li>`).join("")}</ul>`;
/** cls: "code" where the first column holds short codes. */
export const table = (heads: string[], rows: string[][], cls = "") =>
  `<div class="wide"><table${cls && ` class="${cls}"`}><thead><tr>${heads.map((h) => `<th scope="col">${esc(h)}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
export const day = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-CA", { timeZone: "UTC", year: "numeric", month: "long", day: "numeric" });

/** The topics: their address, name, hue and icon as the app's search has them (ui/search/topics.ts). Icons: Lucide's, drawn here as these pages load nothing but their font. */
const NAV: [path: string, name: string, hue: string, icon: string][] = [
  ["/buildings/", "Buildings", "gray", '<path d="M10 12h4M10 8h4M14 21v-3a2 2 0 0 0-4 0v3M6 10H4a2 2 0 0 0-2 2v7a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-2M6 21V5a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v16"/>'],
  ["/food/", "Food", "orange", '<path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2M7 2v20M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/>'],
  ["/study/", "Study spots", "purple", '<path d="M10.293 2.293a1 1 0 0 1 1.414 0l2.5 2.5 5.994 1.227a1 1 0 0 1 .506 1.687l-7 7a1 1 0 0 1-1.687-.506l-1.227-5.994-2.5-2.5a1 1 0 0 1 0-1.414zM14.207 4.793l-3.414 3.414M3 20a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v1a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1zM9.086 6.5l-4.793 4.793a1 1 0 0 0-.18 1.17L7 18"/>'],
  ["/parking/", "Parking", "gray", '<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M9 12h4a2 2 0 0 0 0-4H9.5a.5.5 0 0 0-.5.5V16"/>'],
  ["/dates/", "Dates", "red", '<path d="M16 2v3M17 15.5v1.7l1 .625M21 8.936V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3.935M3 9h9.873M8 2v3"/><circle cx="17" cy="17" r="5"/>'],
];
const svg = (icon: string) => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icon}</svg>`;

/** The app's font under names that last (bake/pages.ts copies them), by weight. */
export const FONTS = { 400: "/fonts/figtree-400.woff2", 600: "/fonts/figtree-600.woff2" };

// colours, sizes and corners: the campus theme's (src/themes/campus/campus.js), which nothing here can import
const CSS = `${Object.entries(FONTS).map(([w, f]) => `@font-face{font-family:Figtree;font-weight:${w};font-display:swap;src:url(${f}) format("woff2")}`).join("")}
:root{color-scheme:light dark;--bg:#f1f1f1;--card:#fff;--ink:#000;--soft:#474747;--line:#00000014;--tile:#f1f1f1;--link:#a02f00;--act:#c2410c;--shadow:0 2px 4px #0000000d,0 4px 12px #0000001a;--gray:#e2e2e2;--on-gray:#474747;--orange:#ffc7a1;--on-orange:#622700;--purple:#f7d5ff;--on-purple:#5c0e6c;--red:#ffc4be;--on-red:#76000c}
@media(prefers-color-scheme:dark){:root{--bg:#1b1b1b;--card:#1b1b1b;--ink:#fff;--soft:#c6c6c6;--line:#ffffff1a;--tile:#282828;--link:#f6b5a0;--shadow:inset 0 0 0 1px #ffffff1a;--gray:#303030;--on-gray:#c6c6c6;--orange:#503424;--on-orange:#ff9e55;--purple:#4a2f51;--on-purple:#e496f6;--red:#5b2b28;--on-red:#ff9890}}
*{box-sizing:border-box}body{margin:0 auto;max-width:56rem;padding:.5rem;background:var(--bg);color:var(--ink);font:400 1rem/1.5 Figtree,-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;overflow-wrap:break-word}
a{color:var(--link);text-underline-offset:.15em}:focus-visible{outline:2px solid var(--act);outline-offset:2px}
header{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between}header nav{display:flex;gap:.5rem;margin:0 -.5rem;padding:.25rem .5rem .75rem;overflow-x:auto;scrollbar-width:none}header a{flex:none}header a{display:flex;align-items:center;gap:.5rem;min-height:2.75rem;padding:0 .875rem;border-radius:9999px;background:var(--card);box-shadow:var(--shadow);color:var(--ink);font-size:.875rem;text-decoration:none}header .home{padding:0 .5rem;background:none;box-shadow:none;font-size:1.0625rem;font-weight:600}header svg{color:var(--soft)}header a:hover{text-decoration:underline}header [aria-current]{background:var(--gray);font-weight:600}
main{padding:1rem;border-radius:.75rem;background:var(--card);box-shadow:var(--shadow)}
.top{display:flex;align-items:center;gap:.75rem;margin-bottom:.75rem}.disc{flex:none;display:grid;place-items:center;width:2.5rem;height:2.5rem;border-radius:9999px}
h1,h2,h3{font-weight:600;text-wrap:balance}h1{margin:0;font-size:1.5rem;line-height:1.25}h2{margin:2rem 0 .5rem;font-size:1.25rem;line-height:1.4}h3{margin:1.5rem 0 .25rem;font-size:1.0625rem}
main img{display:block;width:100%;height:auto;margin:.75rem 0 1rem;border-radius:.625rem}p,ul,dl{max-width:70ch;margin:.5rem 0}ul{padding-left:1.25rem}.act{display:inline-flex;align-items:center;min-height:2.75rem;margin:.25rem 0 .75rem;padding:0 1rem;border-radius:.625rem;background:var(--act);color:#fff;font-weight:600;text-decoration:none}
dl{display:grid;grid-template-columns:minmax(7rem,auto) 1fr;gap:.5rem 1.5rem}dt{color:var(--soft)}dd{margin:0}
.wide{overflow-x:auto}table{table-layout:fixed;border-collapse:collapse;width:100%;font-variant-numeric:tabular-nums}th,td{padding:.625rem .75rem .625rem 0;border-bottom:1px solid var(--line);text-align:left;vertical-align:top}th{padding-block:.25rem;color:var(--soft);font-size:.75rem;font-weight:400}th:first-child{width:32%}th:nth-child(3){width:28%}.code th:first-child{width:6rem}.code th:nth-child(3){width:36%}tr:last-child td{border:0}
td a,.group a,.src a{text-decoration:none}td a:hover,.group a:hover,.src a:hover{text-decoration:underline}
.group{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,2fr);gap:0 1.5rem;padding:.625rem 0;border-top:1px solid var(--line)}.group h2{margin:0;font-size:1rem;line-height:1.5}.group ul{max-width:none;margin:0;padding:0;list-style:none}.group li{display:grid;grid-template-columns:minmax(0,1fr) 9rem 7.5rem;gap:0 .75rem;padding-bottom:.5rem;font-variant-numeric:tabular-nums}.group li:last-child{padding:0}.group span{color:var(--soft)}.group li span:last-child{text-align:right}
@media(max-width:40rem){.group{display:block;padding:.75rem 0}.group h2{margin-bottom:.25rem}.group li{grid-template-columns:minmax(0,1fr) auto;padding:.25rem 0}.group li span:first-of-type{grid-area:2/1;font-size:.875rem}.group li:last-child{padding:.25rem 0}td{font-size:.875rem}th:first-child{width:28%}th:nth-child(3){width:24%}}
@media(pointer:coarse){td a,.group a{display:block;padding:.625rem 0;margin:-.625rem 0}}
.lead{font-size:1.0625rem}.lead p{max-width:60ch;margin:.25rem 0}.lead .act{margin:.75rem 0 .25rem}
.glance{display:grid;grid-template-columns:repeat(auto-fit,minmax(9rem,1fr));gap:.5rem;max-width:none;margin:.75rem 0;padding:0;list-style:none}.glance li{position:relative;padding:.75rem;border-radius:.625rem;background:var(--tile)}.glance b{display:block;font-size:1.25rem;font-weight:600;line-height:1.3;font-variant-numeric:tabular-nums}.glance span{display:block;color:var(--soft);font-size:.875rem;line-height:1.35}.glance a::after{content:"";position:absolute;inset:0;border-radius:inherit}
@media(max-width:40rem){.glance{grid-template-columns:repeat(2,minmax(0,1fr))}.glance b{font-size:1.125rem}.glance li:last-child:nth-child(odd){grid-column:1/-1}header nav{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));flex:1 0 100%;gap:.25rem;margin:0;padding:.25rem 0 .5rem}header nav a{flex-direction:column;justify-content:center;gap:.25rem;min-height:3.25rem;padding:0;border-radius:.625rem;background:none;box-shadow:none;font-size:.75rem}}
.jump{display:flex;flex-wrap:wrap;gap:.5rem;margin:.75rem 0}.jump a{display:flex;align-items:center;min-height:2.75rem;padding:0 .875rem;border-radius:9999px;background:var(--gray);color:var(--ink);font-size:.875rem;text-decoration:none}.jump a:hover{text-decoration:underline}
.fold{border-top:1px solid var(--line)}.fold:last-of-type{border-bottom:1px solid var(--line)}summary{display:flex;align-items:center;gap:.75rem;min-height:3rem;padding:.5rem 0;cursor:pointer;list-style:none;font-weight:600}summary::-webkit-details-marker{display:none}summary small{margin-left:auto;color:var(--soft);font-size:.875rem;font-weight:400;text-align:right}summary::after{content:"";flex:none;width:.5rem;height:.5rem;margin:0 .25rem;border:solid var(--soft);border-width:0 2px 2px 0;transform:translateY(-2px) rotate(45deg)}[open]>summary::after{transform:translateY(2px) rotate(225deg)}.fold>:last-child{margin-bottom:1rem}
.rows{max-width:none;margin:0;padding:0;list-style:none;font-variant-numeric:tabular-nums}.rows li{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:0 1rem;padding:.625rem 0;border-top:1px solid var(--line)}.rows li:first-child{border:0}.rows b{font-weight:600}.rows a{text-decoration:none}.rows a:hover{text-decoration:underline}.rows span{grid-area:2/1;color:var(--soft);font-size:.875rem}.rows i{grid-area:1/2/3/3;align-self:center;font-style:normal;text-align:right}
.fold>[id]{scroll-margin-top:3.5rem}.src,footer,.note{color:var(--soft);font-size:.875rem}footer{padding:.75rem .5rem}`;

/** JSON inside a script tag: "<" escaped, so no data can close it. */
const ld = (o: object) => `<script type="application/ld+json">${JSON.stringify(o).replace(/</g, "\\u003c")}</script>`;

const crumbs = (p: Page) => ({
  "@context": "https://schema.org", "@type": "BreadcrumbList",
  itemListElement: [{ path: "/", name: "Map" }, ...(p.up ? [p.up] : []), { path: p.path, name: p.h1 }]
    .map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: SITE + c.path })),
});

const source = (c: Credit) => `<li>${esc(c.what)}: ${link(c.url, c.source)}${c.read ? `, read ${day(c.read)}` : ", read date not recorded"}</li>`;

export function html(p: Page): string {
  const url = SITE + p.path, topic = NAV.find(([path]) => p.path.startsWith(path));
  return `<!doctype html>
<html lang="en-CA">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.description)}">
<link rel="canonical" href="${url}">
<link rel="icon" href="/icon.svg" type="image/svg+xml">
${Object.values(FONTS).map((f) => `<link rel="preload" href="${f}" as="font" type="font/woff2" crossorigin>`).join("\n")}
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
<style>${CSS}${p.css ?? ""}</style>
</head>
<body>
<header><a class="home" href="/"><img src="/icon.svg" width="28" height="28" alt="">${NAME}</a><nav>${NAV.map(([href, text, , icon]) => `<a href="${href}"${href === p.path ? ' aria-current="page"' : ""}>${svg(icon)}${text}</a>`).join("")}</nav></header>
<main>
<div class="top">${topic ? `<span class="disc" style="background:var(--${topic[2]});color:var(--on-${topic[2]})">${svg(topic[3])}</span>` : ""}<h1>${esc(p.h1)}</h1></div>
<div class="lead">${p.lead}</div>
${p.pic ? `<img src="${esc(new URL(p.pic).pathname)}" width="1200" height="630" alt="${esc(p.h1)} from above, in 3D">` : ""}
${p.body}
${fold("Sources", count(p.sources.length, "source"), `<ul class="src">${p.sources.map(source).join("")}</ul>`)}
</main>
<footer><p>Student-made project. Not official, not affiliated with or endorsed by the University of Calgary. Check the source before you rely on a fact.</p></footer>
</body>
</html>
`;
}
