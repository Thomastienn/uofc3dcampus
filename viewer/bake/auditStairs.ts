// Read-only: every stair of the plans, with the flights drawn for it and the ones it would be guessed if no floor of its shaft
// drew any, for scripts/check_stair_guess.py, which scores the guess. Needs data/graph.
// Usage: node bake/auditStairs.ts <out.json>
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import type { CampusIndex, NavGraph, Point } from "../../schema/floorplan";
import type { Xform } from "../src/geometry.ts";
import { climbs, clue, largest, type Well } from "../src/interior/planProps/stairs.ts";
import { overlap } from "../src/interior/planProps/flights.ts";
import { readWells } from "../src/interior/planProps/wells.ts";
import { drawn } from "../src/route/graphs.ts";

const DATA = new URL("../../data/", import.meta.url).pathname;
const read = (f: string) => JSON.parse(readFileSync(DATA + f, "utf8"));
const layout: Record<string, { floors: Record<string, Xform> }> = read("layout.json").buildings;
const rect = (poly: Point[]) => (poly.length ? largest(poly) : null);

const rows = (read("campus.json") as CampusIndex).buildings.filter((b) => layout[b.id] && existsSync(DATA + `graph/${b.id}.json`)).flatMap((b) => {
  const wells = [...readWells(read(b.file).floors, layout[b.id].floors, drawn(read(`graph/${b.id}.json`) as NavGraph)).values()];
  const byId = new Map(wells.map((w) => [w.id, w])), under = new Set(wells.map((w) => w.up));
  const real = climbs(wells), blind = climbs(wells.map((w) => ({ ...w, flights: [], small: [] })));
  return wells.filter((w) => !under.has(w.id)).flatMap((base) => {
    const out = [];
    for (let w: Well = base, above: Well | undefined; w.up && (above = byId.get(w.up)); w = above) {
      if (!w.poly.length) continue;
      const { run, guess } = real.get(w.id)!, here = [...w.flights, ...above.flights];
      // the truth: a whole storey of treads (15 or more) drawn here, not taken from another floor of the shaft
      const known = !guess && run.reduce((s, c) => s + c.n, 0) >= 15 && run.every((c) => c.n < 3 || here.some((f) => overlap(f, c) > 0.4));
      out.push({ id: w.id, building: b.id, shaft: base.id, poly: w.poly, doors: w.doors, doorsAbove: above.doors, own: rect(w.poly), above: rect(above.poly),
        guessed: guess, drawn: known ? run.filter((c) => c.n > 2) : null, marked: !!clue(w, w === base), guess: blind.get(w.id)!.run });
    }
    return out;
  });
});
writeFileSync(process.argv[2], JSON.stringify(rows));
