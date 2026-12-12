import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { handle } from "../booking/worker.ts";
import { AREAS, areaName, isLive, leaves, libraryOpen, mostSpace } from "./areas.ts";
import { readPage } from "./read.ts";

/** The page's markup with made-up numbers. */
const tr = (name: string, depth: number, status: string, percent: number, map = "") =>
  `<tr b-x1><td class="c-table__td" style="--depth: ${depth};" b-x1>${name}</td><td class="c-table__td c-text-interval" data-text-interval="5" b-x1>${status}</td>
   <td class="c-table__td" b-x1><div class="c-progressbar" b-x1><div data-progress-interval="5" style="--percentage: ${percent}" b-x1>${percent}%</div></div></td><td class="c-table__td" b-x1>${map && `<a href="${map}" target="_blank">View Map<span> opens a new window</span></a>`}</td></tr>`;
const PAGE = `<table><thead><tr><th scope="col">Location</th><th scope="col">Status</th></tr></thead><tbody>${[
  tr("1st Floor", 0, "Busy", 50, "/images/one.webp"),
  tr("5th Floor", 0, "Not Busy", 12, "/images/five.webp"),
  tr("TFDL 5th FLR", 1, "Not Busy", 20),
  tr("TFDL 5th FLR Grad Commons (Restricted Access)", 1, "Not Busy", 3),
  tr("TFDL 5th FLR New Wing", 1, "Not Busy", 1),
].join("")}</tbody></table><p>Last Updated: Friday, 4 December 2026 09:05:06 MST</p>`;

test("readPage: every column, and the page's MST clock read as UTC-6", () => {
  const o = readPage(PAGE);
  assert.equal(new Date(o.at).toISOString(), "2026-12-04T15:05:06.000Z");
  assert.equal(o.stamp, "Friday, 4 December 2026 09:05:06 MST");
  assert.equal(o.rows.length, 5); // a name we do not know is kept too
  assert.deepEqual(o.rows[0], { name: "1st Floor", depth: 0, status: "Busy", percent: 50, map: "https://library.ucalgary.ca/images/one.webp" });
  assert.deepEqual(o.rows[2], { name: "TFDL 5th FLR", depth: 1, status: "Not Busy", percent: 20 });
});

test("readPage: a page with no rows or no time is a failure, not empty floors", () => {
  assert.throws(() => readPage("<p>Last Updated: Friday, 4 December 2026 09:05:06 MST</p>"));
  assert.throws(() => readPage(PAGE.replace("December", "Smarch")));
});

test("/api/occupancy: a failure is a 502 and not kept; an answer is kept a minute", async () => {
  let calls = 0, body = "down for repairs";
  const get = () => handle(new Request("https://campus.example/api/occupancy"), (async () => (calls++, new Response(body))) as typeof fetch);
  assert.equal((await get()).status, 502);
  body = PAGE;
  const r = await get();
  assert.equal(r.status, 200);
  assert.equal((await r.json()).rows.length, 5);
  await get();
  assert.equal(calls, 2);
});

test("mostSpace: least full leaf, never a restricted area, nor one our plans lack", () => {
  const { rows } = readPage(PAGE);
  assert.deepEqual(leaves(rows).map((r) => r.percent), [50, 20, 3, 1]);
  assert.equal(mostSpace(rows)?.name, "TFDL 5th FLR");
  assert.equal(mostSpace([]), undefined);
});

test("names, age and hours", () => {
  assert.deepEqual(["TFDL 5th FLR", "TFDL 3rd FLR NE Corner", "6th Floor"].map(areaName), ["Main area", "NE Corner", "6th Floor"]);
  const o = readPage(PAGE);
  assert.ok(isLive(o, o.at + 14 * 60e3) && !isLive(o, o.at + 15 * 60e3) && !isLive(null));
  const at = (s: string) => libraryOpen(Date.parse(`${s}-06:00`));
  assert.deepEqual(["2026-12-11T06:59", "2026-12-11T07:00", "2026-12-11T22:59", "2026-12-11T23:00", "2026-12-12T09:59", "2026-12-13T10:00"].map(at), [false, true, true, false, false, true]);
});

test("AREAS: every room is on its floor's plan, in one area only", () => {
  const plan = JSON.parse(readFileSync(new URL("../../../data/TFDL.json", import.meta.url), "utf8")) as { floors: { id: string; spaces: { label: string | null }[] }[] };
  const seen = new Set<string>();
  for (const [name, a] of Object.entries(AREAS))
    for (const r of a.rooms) {
      assert.ok(plan.floors.find((f) => f.id === a.f)!.spaces.some((s) => s.label === r), `${name}: ${r}`);
      assert.ok(!seen.has(`${a.f} ${r}`), `${r} twice`);
      seen.add(`${a.f} ${r}`);
    }
});
