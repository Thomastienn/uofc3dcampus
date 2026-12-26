import assert from "node:assert/strict";
import { test } from "node:test";
import "../dev/nodeImports.ts";

const note = (n: number, place: string) => ({ n, place, text: `note ${n}`, day: "2026-12-26" });
const asked: string[] = [];
globalThis.fetch = (async (url: string, init?: RequestInit) => {
  asked.push(`${init?.method ?? "GET"} ${url}`);
  if (init?.method === "POST") return Response.json({ ...note(9, "ICT 114"), state: "shown" });
  if (init?.method) return Response.json({ ok: true });
  if (!url.includes("?")) return Response.json([{ ...note(8, "ICT 114"), count: 2 }, { ...note(5, "ICT"), count: 1 }]);
  return Response.json(url.includes("before") ? { notes: [note(3, "ICT 114")], more: false } : { notes: [note(8, "ICT 114"), note(5, "ICT")], more: true });
}) as typeof fetch;
const { notes } = await import("./live.ts");
const card = () => notes.get().pages.ICT!.notes.map((x) => x.n), latest = () => notes.get().latest!.map((x) => [x.place, x.n, x.count]);

test("a card asks only when opened, then for older ones, and not past the oldest", async () => {
  await notes.load();
  assert.deepEqual(notes.get().pages, {});
  await Promise.all([notes.more("ICT"), notes.more("ICT")]);
  await notes.more("ICT");
  await notes.more("ICT");
  assert.deepEqual(asked, ["GET /api/notes", "GET /api/notes?of=ICT", "GET /api/notes?of=ICT&before=5"]);
  assert.deepEqual(card(), [8, 5, 3]);
});

test("a note left in a room is on its building's card at once; one taken down gives the map the room's next", async () => {
  await notes.leave("a".repeat(22), "ICT 114", "note 9");
  assert.deepEqual([card(), latest()], [[9, 8, 5, 3], [["ICT 114", 9, 3], ["ICT", 5, 1]]]);
  await notes.takeBack(notes.get().mine[0]);
  await notes.report(5);
  assert.deepEqual([card(), latest()], [[8, 3], [["ICT 114", 8, 2]]]);
});
