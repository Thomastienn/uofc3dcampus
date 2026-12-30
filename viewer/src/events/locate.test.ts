import assert from "node:assert/strict";
import { test } from "node:test";
import "../dev/nodeImports.ts";
import type { Listed } from "./events.ts";

const { locate, pinsOf } = await import("./locate.ts"), { bind, ui } = await import("../ui/store.ts");
const ids = ["MS", "ICT", "TFDL", "SB", "SA", "EDC", "KNB", "AD", "PF"];
bind({ search: () => [] } as never);
ui.set({ buildings: ids.map((id) => ({ id, name: id })) });
const at = (title: string, b?: string) => ({ title, where: b ? { kind: "building", b, rooms: [] } : { kind: "none" } }) as unknown as Listed;

test("pins: the soonest event of each place, none for one that is nowhere, eight at most", () => {
  const opened: string[] = [], open = (e: Listed) => void opened.push(e.title);
  const pins = pinsOf([at("Online"), at("Chess", "MS"), at("Film", "MS"), at("Gala", "ICT")], open);
  assert.deepEqual(pins.map((p) => p.text), ["Chess", "Gala"]);
  pins[1].open();
  assert.deepEqual(opened, ["Gala"]);
  assert.equal(pinsOf(ids.map((b) => at(b, b)), open).length, 8);
});

test("a room the event centre lets opens as its place, which says how many it holds; else as the room", () => {
  const room = { b: "MH", bName: "MacEwan Hall", f: "MH/F01", level: "01", room: "101" }, den = { kind: "food", name: "The Den", sub: "", x: 0, z: 0, holds: { made: "2020-06", seats: { banquet: 150 } } };
  const where = { kind: "building" as const, b: "MH", rooms: ["101"], name: "The Den" };
  bind({ search: (q: string) => (q === "The Den" ? [den] : [room]) } as never);
  assert.equal(locate(where)?.to, den);
  bind({ search: () => [room] } as never);
  assert.equal(locate(where)?.to, room);
});
