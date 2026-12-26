import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import type { NavGraph } from "../../../../schema/floorplan";
import { handle } from "../../booking/worker.ts";
import { merge } from "../../route/nav.ts";
import type { Amenities } from "../places/amenities.ts";
import { around, enters, fenced } from "./list.ts";
import { readAreas } from "./read.ts";

const DATA = new URL("../../../../data/", import.meta.url), read = (f: string) => JSON.parse(readFileSync(new URL(f, DATA), "utf8"));
/** The university's server's answer, two features of it (2026-12-26), cut short. */
const answer = (features: unknown[]) => ({ geometryType: "esriGeometryPolygon", features });
const west = { attributes: { Note: "Construction Zone. No entry. " }, geometry: { rings: [[[-114.141510378284, 51.0813224098878], [-114.141574821657, 51.0790463045214], [-114.144715859298, 51.079059860089], [-114.144642786453, 51.0813175222015], [-114.141510378284, 51.0813224098878]]] } };

test("the live list reads as the one built in does; one far from campus and a broken one are left out", () => {
  const far = { attributes: { Note: "Foothills" }, geometry: { rings: [[[-114.0, 51.0], [-114.0, 51.01], [-114.01, 51.01], [-114.0, 51.0]]] } };
  assert.deepEqual(readAreas(answer([west, far, { attributes: { Note: null }, geometry: west.geometry }, { attributes: { Note: "x" } }])),
    (read("amenities.json") as Amenities).closed!.filter((a) => a.note === "Construction Zone. No entry."));
  assert.deepEqual(readAreas(answer([])), []); // nothing is closed: a list too
});

test("a road is cut where it runs through an area: the parts outside stay, in their own direction", () => {
  const ring: [number, number][] = [[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]], road = { hw: "service", pts: [-20, 5, -10, 5, 5, 5, 20, 5, 30, 5] };
  assert.deepEqual(around([road], [{ ring }]), [{ hw: "service", pts: [-20, 5, -10, 5] }, { hw: "service", pts: [20, 5, 30, 5] }]);
  assert.deepEqual(around([road, { hw: "service", pts: [2, 2, 8, 8] }], []), [road, { hw: "service", pts: [2, 2, 8, 8] }]);
  assert.deepEqual(around([{ pts: [2, 2, 8, 8] }], [{ ring }]), []);
});

test("an error the server sends as an answer is a failure, not an empty list", async () => {
  assert.throws(() => readAreas({ error: { code: 400 } }));
  const ask = (body: unknown) => handle(new Request("https://campus.example/api/closed"), (async () => new Response(JSON.stringify(body))) as unknown as typeof fetch);
  assert.equal((await ask({ error: { code: 400 } })).status, 502);
  const ok = await ask(answer([west])), got = await ok.json();
  assert.deepEqual([ok.status, got.areas.length, /^\d{4}-\d\d-\d\d$/.test(got.read)], [200, 1, true]);
});

test("a walk goes into an area by an end in it or a side it crosses", () => {
  const ring: [number, number][] = [[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]];
  assert.deepEqual([[[5, 5], [20, 5]], [[-5, 5], [15, 5]], [[-5, -5], [15, -5]]].map(([p, q]) => enters(p, q, ring)), [true, true, false]);
});

test("routes keep off the walks of the list they are given: an area gone from it opens, a new one closes", () => {
  const n = (id: string, x: number) => ({ id, kind: "outdoor", floorId: "outdoor", point: [x, 0] }), e = (from: string, to: string, closed?: string) => ({ from, to, kind: "walk", length: 10, ...(closed && { closed }) });
  const nav = { nodes: [n("a", 0), n("b", 10), n("c", 20)], edges: [e("a", "b", "old"), e("b", "c")] } as unknown as NavGraph;
  const now = fenced(nav, [{ note: "new", ring: [[15, -5], [25, -5], [25, 5], [15, 5], [15, -5]] }]);
  assert.deepEqual(now.edges.map((x) => x.closed), [undefined, "new"]);
  assert.equal(nav.edges[0].closed, "old"); // the graph file is shared: not changed
});

test("with the built-in list the app marks the walks scripts/nav_closed.py does", { skip: !existsSync(new URL("graph/campus.json", DATA)) }, () => {
  const nav = merge(readdirSync(new URL("graph/", DATA)).filter((f) => f.endsWith(".json") && f !== "inputs.json").map((f) => read(`graph/${f}`)));
  const now = fenced(nav, (read("amenities.json") as Amenities).closed!);
  assert.deepEqual(now.edges.flatMap((x, i) => (x.closed === nav.edges[i].closed ? [] : [`${x.from} ${x.to}: ${nav.edges[i].closed} -> ${x.closed}`])), []);
  assert.ok(now.edges.some((x) => x.closed));
});
