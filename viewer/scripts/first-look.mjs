// How much each part of the overlay shows before anyone taps or scrolls: a picture and a count of words, controls and lines, on a phone and on a desktop.
// Fails when a phone's screen, its sheet raised, says more words than first-look.json allows it, when a card does not end with its sources, or when one row holds
// more than five actions. CI runs it on the phone's width.
// node viewer/scripts/first-look.mjs <app url> <out dir> [<name>...]        needs a server (dev-up.sh); PHONE=1 or PHONE=0: only that width, so both can run at once; TABS=3: pages at once
// node viewer/scripts/first-look.mjs --compare <before dir> <after dir>     the counts side by side
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";

/** name: [url suffix, ...steps]. A step is a button's name to press, or { type } for the search field (in: another one), { focus: true } for a tap on it. */
const SURFACES = {
  map: [""],
  "search-empty": ["", { focus: true }],
  "search-more": ["", { focus: true }, "More"],
  "search-coffee": ["", { type: "coffee" }],
  "search-room": ["", { type: "ms 211" }],
  "search-course": ["", { type: "cpsc 331" }],
  "search-need": ["", { type: "warm up my lunch" }],
  "search-none": ["", { type: "qqzz 999" }],
  lost: ["x=1&place=zzz%20999"],
  "find-food": ["find=food"],
  "find-study": ["find=study"],
  "building-MS": ["b=MS"],
  "building-MSC": ["b=MSC"],
  "building-TFDL": ["b=TFDL"],
  "floor-MS2": ["b=MS&floor=2"],
  "room-class": ["place=ST%20140"],
  "room-office": ["place=MS%20211"],
  "place-cafe": ["place=tim%20hortons"],
  "place-lot": ["place=lot%2010"],
  "place-stop": ["place=university%20station"],
  "place-art": ["place=prairie%20chicken"],
  "room-book": ["place=TFDL%20330D"],
  "room-site": ["place=ENG%20107"],
  "place-service": ["place=campus%20food%20bank"],
  "place-lockers": ["place=lockers%20(mathematical%20sciences,%20main%20floor)"],
  directions: ["place=ST%20140", "Directions"],
  route: ["from=MS%20211&to=ST%20140"],
  "route-options": ["from=MS%20211&to=ST%20140", "Route options"],
  "route-far": ["from=MS%20211&to=OO%20100"],
  walk: ["from=MS%20211&to=OO%20100", "Show me the way"],
  arrived: ["from=MS%20211&to=ST%20140", "Show me the way"],
  layers: ["", "Layers"],
  "mode-open": ["", "Layers", "Open now"],
  "mode-busy": ["", "Layers", "How busy"],
  year: ["year=1990"],
  settings: ["", "Settings"],
  "settings-graphics": ["", "Settings", "Graphics"],
  "settings-about": ["", "Settings", "About"],
  "settings-labels": ["", "Settings", "Labels"],
  "settings-map": ["", "Settings", "On the map"],
  "settings-campus": ["", "Settings", "Campus"],
  "settings-app": ["", "Settings", "App and offline"],
  "settings-key": ["", "Settings", "Map key"],
  "settings-sky": ["", "Settings", "Graphics", "Sky and seasons"],
  "settings-scenery": ["", "Settings", "Graphics", "Scenery"],
  "settings-models": ["", "Settings", "Graphics", "Buildings and structures"],
  "settings-advanced": ["", "Settings", "Graphics", "Advanced graphics"],
  busy: ["list=busy"],
  book: ["list=book"],
  classes: ["", { focus: true }, "More", "My classes"],
  "classes-mine": ["", { focus: true }, "More", "My classes", "No file?", { in: ".overlay textarea", type: "CPSC 331 L01, CPSC 331 T03, MATH 211 L01, STAT 205 L01" }, "Add these classes"],
  clubs: ["list=clubs"],
  courses: ["list=courses"],
  "courses-one": ["list=courses&kind=SC"],
  dates: ["list=dates"],
  events: ["list=events"],
  notes: ["list=notes"],
  notices: ["list=notices"],
  programs: ["list=programs"],
  "programs-one": ["list=programs&kind=SC"],
  staff: ["list=staff"],
  person: ["person=profiles.ucalgary.ca/philip-fong"],
  work: ["list=work"],
  awards: ["list=awards"],
  award: ["award=charles-w-berard-undergraduate-scholarship-natural-resources-environmental-law"],
  course: ["course=CPSC%20331"],
  degree: ["degree=CPSCBSC"],
  nearby: ["", { focus: true }, "Nearby"],
  parking: ["", { focus: true }, "Parking"],
  "park-near": ["b=MS", "Parking"],
  numbers: ["numbers"],
  reach: ["reach=MS%20211&min=5"],
  meet: ["", { focus: true }, "More", "Meet in the middle"],
  explore: ["explore"],
  "explore-in": ["explore&b=MSC&floor=2"],
  teleport: ["explore", "Teleport"],
  "card-menu": ["b=MS", "More options"],
  report: ["b=MS", "More options", "Report a problem"],
  "print-sheet": ["place=ST%20140", "More options", "Print directions"],
};
const VIEWS = { phone: { width: 390, height: 844, hasTouch: true, isMobile: true, q: "phone=1" }, desktop: { width: 1280, height: 800, q: "phone=0" } };

if (process.argv[2] === "--compare") {
  const [was, now] = process.argv.slice(3, 5).map((d) => JSON.parse(readFileSync(`${d}/counts.json`, "utf8")));
  const row = (n, a, b) => [a?.[n] ?? "-", b?.[n] ?? "-"].join(" > ").padEnd(13);
  console.log("surface".padEnd(28) + ["words", "controls", "lines"].map((n) => n.padEnd(13)).join(""));
  for (const k of Object.keys({ ...was, ...now }).sort()) console.log(k.padEnd(28) + ["words", "controls", "lines"].map((n) => row(n, was[k], now[k])).join(""));
  const both = Object.keys(was).filter((k) => now[k]), sum = (o, n) => both.reduce((t, k) => t + o[k][n], 0);
  console.log("total".padEnd(28) + ["words", "controls", "lines"].map((n) => `${sum(was, n)} > ${sum(now, n)}`.padEnd(13)).join(""));
  process.exit(0);
}

const [url, out, ...only] = process.argv.slice(2);
if (!out) { console.error(readFileSync(new URL(import.meta.url), "utf8").split("\n").slice(2, 4).join("\n")); process.exit(2); }
mkdirSync(out, { recursive: true });
if (!process.env.LOCKED && !process.env.CI) { // one of shot.sh's two browser slots, as this machine runs no more than two at once
  const TAKEN = 75;
  for (let slot = 1; ; slot = 3 - slot) {
    const { status } = spawnSync("flock", ["-n", "-E", `${TAKEN}`, `${process.env.XDG_RUNTIME_DIR ?? "/tmp"}/campusfinder-shot.${slot}`, process.execPath, ...process.argv.slice(1)], { stdio: "inherit", env: { ...process.env, LOCKED: "1" } });
    if (status !== TAKEN) process.exit(status ?? 1);
    if (slot === 2) spawnSync("sleep", ["1"]);
  }
}
// where dev-up.sh links it
const { default: puppeteer } = await import(createRequire(new URL("../../city/web/x.js", import.meta.url)).resolve("puppeteer-core"));

/** Runs in the page: what of the overlay and its dialogs can be seen now. A word cut off by its scroller or the screen's edge is not on the first look. */
const count = () => {
  const roots = [document.querySelector(".overlay"), ...document.querySelectorAll("dialog[open], [popover]:popover-open")].filter(Boolean);
  const seen = new Set(), lines = new Set();
  let words = 0;
  const visible = (el, r) => {
    if (r.width < 2 || r.height < 2) return false;
    const x = r.x + r.width / 2, y = r.y + r.height / 2;
    if (x < 0 || y < 0 || x > innerWidth || y > innerHeight) return false;
    const top = document.elementFromPoint(x, y);
    return !!top && (el.contains(top) || top.contains(el) && !top.matches("canvas") || top.closest("button,a,label")?.contains(el));
  };
  for (const root of roots) {
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walk.nextNode(); n; n = walk.nextNode()) {
      const text = n.data.trim(), el = n.parentElement;
      if (!text || seen.has(n) || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      if (el.getBoundingClientRect().width < 2) continue; // words for screen readers alone, in a box of one pixel
      const range = document.createRange();
      range.selectNodeContents(n);
      const rects = [...range.getClientRects()].filter((r) => visible(el, r));
      if (!rects.length) continue;
      seen.add(n);
      words += Math.round(text.split(/\s+/).length * rects.length / range.getClientRects().length);
      for (const r of rects) lines.add(`${Math.round(r.y / 6)}`);
    }
  }
  const controls = roots.flatMap((r) => [...r.querySelectorAll("button, a[href], input, select, textarea, [role=slider], [role=switch], [role=radio], [role=tab]")])
    .filter((c, i, all) => all.indexOf(c) === i && c.checkVisibility({ opacityProperty: true, visibilityProperty: true }) && visible(c, c.getBoundingClientRect())).length;
  const acts = Math.max(0, ...[...document.querySelectorAll(".ui-actions")].map((r) => r.querySelectorAll(".ui-action").length));
  return { words, controls, lines: lines.size, acts, last: roots[0].innerText.trim().split("\n").at(-1), text: roots.map((r) => r.innerText).join("\n").replace(/\n+/g, " | ").slice(0, 6000) };
};
/** Runs in the page: presses the control of that name, once it is there. */
const press = (name) => {
  const all = [...document.querySelectorAll("button, a, [role=menuitem], [role=tab], [role=radio], [role=option]")].filter((b) => b.checkVisibility());
  const said = (b) => (b.getAttribute("aria-label") ?? b.innerText).trim().replace(/\s+/g, " ");
  const hit = all.find((b) => said(b) === name) ?? all.find((b) => said(b).startsWith(name));
  if (!hit) return false;
  hit.scrollIntoView({ block: "nearest", inline: "nearest" });
  hit.click();
  return true;
};
/** Runs in the page: where a phone's sheet starts; null without one, and under a menu or a dialog, which would take the tap. */
const sheetTop = () => {
  const s = document.querySelector(".astryx-bottom-sheet");
  if (!s?.checkVisibility()) return null;
  const { top } = s.getBoundingClientRect(), hit = document.elementFromPoint(innerWidth / 2, top + 12), over = hit?.closest("[popover]:popover-open, dialog[open]");
  return s.contains(hit) && (!over || over.contains(s)) ? top : null;
};
const settled = async (p, most) => { // the overlay is there, no button of it is busy and nothing in it has changed for 0.6 s
  await p.waitForFunction(() => { const said = document.querySelector(".overlay")?.innerText.trim(), t = said + document.querySelectorAll("dialog[open]").length, now = performance.now(); if (window.__t !== t) { window.__t = t; window.__at = now; } return said && now - window.__at > 600 && !document.querySelector(".overlay [aria-busy=true]"); }, { timeout: most, polling: 100 }).catch(() => {});
};

// GitHub has no graphics card, and only the app's own server answers there
const DRAW = process.env.CI ? ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", `--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE ${new URL(url).hostname}`] : ["--use-angle=vulkan", "--ignore-gpu-blocklist", "--enable-gpu"];
const b = await puppeteer.launch({ executablePath: "/usr/bin/google-chrome", headless: true, protocolTimeout: 120000, args: [...DRAW, "--no-first-run", "--disable-renderer-backgrounding", "--disable-backgrounding-occluded-windows"] });
const jobs = Object.entries(VIEWS).filter(([v]) => process.env.PHONE === undefined || (process.env.PHONE === "1") === (v === "phone"))
  .flatMap(([v, view]) => Object.keys(SURFACES).filter((n) => !only.length || only.includes(n)).map((n) => ({ n, v, view })));
const counts = {}, failed = [];
let next = 0;
const tab = async () => {
  const ctx = await b.createBrowserContext(); // its own storage, and the files of the page before
  for (let j = jobs[next++]; j; j = jobs[next++]) {
    const p = await ctx.newPage(), key = `${j.n}.${j.v}`, [suffix, ...steps] = SURFACES[j.n], most = j.n === "walk" ? 2500 : 25000; // a walk never stands still
    const card = /^(b|place|find|list|course|degree|award|person|from|numbers|reach)\b/.test(suffix);
    try {
      await p.evaluateOnNewDocument(() => localStorage.clear());
      await p.setViewport(j.view);
      await p.emulateTimezone("Etc/GMT+6"); // the campus's (hours.ts CAMPUS_TZ), which time= below is read in: GitHub's machines are on UTC
      await p.goto(`${url}/?${[suffix, j.view.q, "quality=verylow", "time=13:00", "date=2027-01-13", "weather=-5"].filter(Boolean).join("&")}`, { timeout: 90000 });
      await p.waitForFunction("document.documentElement.dataset.ready", { timeout: 100000, polling: 100 });
      if (card) await p.waitForSelector(".overlay h2", { timeout: 60000 }); // the card of the link: on a slow machine it comes after the map
      await settled(p, most);
      for (const s of steps) {
        if (typeof s === "string") {
          if (!(await p.waitForFunction(press, { timeout: 8000, polling: 200 }, s).then(() => true, () => false))) throw new Error(`no "${s}"`);
        } else {
          await p.click(s.in ?? ".overlay input");
          if (s.type) await p.keyboard.type(s.type, { delay: 10 });
        }
        await settled(p, most);
      }
      counts[key] = await p.evaluate(count);
      await p.screenshot({ path: `${out}/${key}.jpg`, type: "jpeg", quality: 82 });
      // a card that says so has few words, and would pass
      if (counts[key].text.includes("Could not load")) failed.push(`${key}: could not load`);
      // a phone's sheet, raised as a tap on its handle does
      const top = j.v === "phone" ? await p.evaluate(sheetTop) : null;
      if (top !== null) {
        await p.touchscreen.tap(j.view.width / 2, top + 12);
        await settled(p, most);
        await new Promise((r) => setTimeout(r, 500));
        counts[`${j.n}.up`] = await p.evaluate(count);
        await p.screenshot({ path: `${out}/${j.n}.up.jpg`, type: "jpeg", quality: 82 });
      } else if (card && !steps.length && j.v === "phone") failed.push(`${key}: no sheet to raise, so its words were not counted`);
    } catch (e) { failed.push(`${key}: ${String(e.message).split("\n")[0]}`); await p.screenshot({ path: `${out}/${key}.jpg`, type: "jpeg", quality: 60 }).catch(() => {}); }
    await p.close();
  }
};
await Promise.all(Array.from({ length: +(process.env.TABS ?? 3) }, tab));
await b.close();
// beside what an earlier run left there, such as the other width's
const kept = existsSync(`${out}/counts.json`) ? JSON.parse(readFileSync(`${out}/counts.json`, "utf8")) : {};
writeFileSync(`${out}/counts.json`, JSON.stringify(Object.fromEntries(Object.entries({ ...kept, ...counts }).sort()), null, 1));
for (const [k, c] of Object.entries(counts).sort()) console.log(k.padEnd(28), String(c.words).padStart(4), "words", String(c.controls).padStart(3), "controls", String(c.lines).padStart(3), "lines");
const MOST = JSON.parse(readFileSync(new URL("first-look.json", import.meta.url), "utf8"));
for (const n of Object.keys(SURFACES)) {
  const words = Math.max(...["phone", "up"].map((v) => counts[`${n}.${v}`]?.words ?? 0));
  if (words > (MOST[n] ?? 0)) failed.push(`${n}: ${words} words, ${MOST[n] ? `${MOST[n]} at most. Put something behind a tap or draw it (DESIGN.md, the First Look Rule)` : "and no limit in first-look.json yet"}`);
}
for (const [n, [suffix, ...steps]] of Object.entries(SURFACES)) {
  const c = counts[`${n}.phone`];
  if (c?.acts > 5) failed.push(`${n}: ${c.acts} actions in one row, 5 at most. The rest goes in the header's menu`);
  // the card of one thing; an artwork's comes from the app's own model and has none
  if (c && !steps.length && n !== "place-art" && /^(b|place|person|award|course|degree)=/.test(suffix) && !/^\d+ sources?/.test(c.last)) failed.push(`${n}: ends with "${c.last}", not with its sources`);
}
if (failed.length) {
  console.log(`FAILED\n${failed.join("\n")}`);
  process.exitCode = 1;
}
