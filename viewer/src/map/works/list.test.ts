import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import type { NavGraph } from "../../../../schema/floorplan";
import { handle } from "../../booking/worker.ts";
import { merge } from "../../route/nav.ts";
import type { Amenities } from "../places/amenities.ts";
import { enters, fenced, markClosed, siteModel } from "./list.ts";
import { readAreas } from "./read.ts";

const DATA = new URL("../../../../data/", import.meta.url), read = (f: string) => JSON.parse(readFileSync(new URL(f, DATA), "utf8"));
/** The university's server's answer, two features of it (2026-12-26), cut short. */
const answer = (features: unknown[]) => ({ geometryType: "esriGeometryPolygon", features });
const west = { attributes: { Note: "Construction Zone. No entry. " }, geometry: { rings: [[[-114.141510378284, 51.0813224098878], [-114.141574821657, 51.0790463045214], [-114.144715859298, 51.079059860089], [-114.144642786453, 51.0813175222015], [-114.141510378284, 51.0813224098878]]] } };

test("the live list reads as the one built in does; one far from campus and a broken one are left out, one with no note stays", () => {
  const far = { attributes: { Note: "Foothills" }, geometry: { rings: [[[-114.0, 51.0], [-114.0, 51.01], [-114.01, 51.01], [-114.0, 51.0]]] } };
  // as scripts/fetch_amenities.py wrote it that day
  const built = { note: "Construction Zone. No entry.", ring: [[-804.1, -369.4], [-808.6, -116.3], [-1028.0, -117.9], [-1022.9, -368.9], [-804.1, -369.4]] };
  assert.deepEqual(readAreas(answer([west, far, { attributes: { Note: null }, geometry: west.geometry }, { attributes: { Note: "x" } }])), [built, { ...built, note: "Closed area" }]);
  assert.deepEqual(readAreas(answer([])), []); // nothing is closed: a list too
  assert.deepEqual(readAreas(answer([far])), []);
  assert.throws(() => readAreas(answer([{ attributes: { Note: "x" } }]))); // areas, none with an outline: not understood
});

test("the live list counts before the one built in; with no answer, an error or a pinned date the one built in does", async (t) => {
  const ring: [number, number][] = [[0, 0], [10, 0], [10, 10], [0, 0]], builtIn = [{ note: "built in", ring }], now = [{ note: "now", ring }];
  const asked: string[] = [], was = globalThis.location;
  t.after(() => Object.assign(globalThis, { location: was }));
  /** The list a new visit at `search` gets while the Worker answers `api` and the built-in file `file`. */
  const visit = async (id: string, api: () => Response, file: () => Response, search = "") => {
    Object.assign(globalThis, { location: { search } });
    t.mock.method(globalThis, "fetch", async (url: string) => { asked.push(url); return url === "/api/closed" ? api() : file(); });
    return ((await import(`./list.ts?${id}`)) as typeof import("./list.ts")).closedNow();
  };
  const down = () => new Response("", { status: 502 }), live = () => Response.json({ read: "2026-12-26", areas: now }), file = () => Response.json({ closed: builtIn });
  assert.deepEqual(await visit("live", live, file), { read: "2026-12-26", areas: now });
  assert.deepEqual(await visit("ended", () => Response.json({ read: "2026-12-26", areas: [] }), file), { read: "2026-12-26", areas: [] });
  assert.deepEqual(await visit("down", down, file), { areas: builtIn });
  assert.deepEqual(await visit("not a list", () => Response.json({}), file), { areas: builtIn });
  assert.deepEqual(await visit("offline", () => { throw new TypeError("offline"); }, down), { areas: [] });
  asked.length = 0;
  assert.deepEqual(await visit("pinned", live, file, "?date=07-15"), { areas: builtIn });
  assert.deepEqual(asked, ["/amenities.json"]);
});

test("the fences known of an area stand in for its outline in the live list, until the university draws it anew", () => {
  const box = (w: number): [number, number][] => [[0, 0], [w, 0], [w, 10], [0, 10], [0, 0]];
  const built = [{ note: "Lot", ring: box(4), listed: box(10), seen: "May 2026" }, { note: "Lot", ring: box(2), listed: box(10), seen: "May 2026" }];
  const live = (note: string, w: number) => [{ note, ring: box(w) }];
  assert.deepEqual(fenced(live("Lot", 10.1), built), built);
  for (const other of [live("Lot", 12), live("Lot 2", 10)]) assert.deepEqual(fenced(other, built), other);
  assert.deepEqual(fenced([], built), []); // over: its fences go too
});

test("a building shows unfinished only while its ground is closed, and only if it has such a model", () => {
  const ring: [number, number][] = [[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]], tiers = new Set(["/models/A/A_site.glb"]);
  assert.equal(siteModel("/models/A/A.glb", [5, 5], tiers, [{ ring }]), "/models/A/A_site.glb");
  assert.equal(siteModel("/models/A/A.glb", [50, 5], tiers, [{ ring }]), undefined);
  assert.equal(siteModel("/models/A/A.glb", [5, 5], tiers, []), undefined);
  assert.equal(siteModel("/models/B/B.glb", [5, 5], tiers, [{ ring }]), undefined);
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
  const now = markClosed(nav, [{ note: "new", ring: [[15, -5], [25, -5], [25, 5], [15, 5], [15, -5]] }]);
  assert.deepEqual(now.edges.map((x) => x.closed), [undefined, "new"]);
  assert.equal(nav.edges[0].closed, "old"); // the graph file is shared: not changed
});

test("with the built-in list the app marks the walks scripts/nav_closed.py does", { skip: !existsSync(new URL("graph/campus.json", DATA)) }, () => {
  const nav = merge(readdirSync(new URL("graph/", DATA)).filter((f) => f.endsWith(".json") && f !== "inputs.json").map((f) => read(`graph/${f}`)));
  const now = markClosed(nav, (read("amenities.json") as Amenities).closed!);
  assert.deepEqual(now.edges.flatMap((x, i) => (x.closed === nav.edges[i].closed ? [] : [`${x.from} ${x.to}: ${nav.edges[i].closed} -> ${x.closed}`])), []);
});
