import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { Vector3 } from "three";
import { lookingUpAt, type Sky } from "./above.ts";
import { equatorial, moonAt, planetsAt, starTurn } from "./places.ts";

const { figures } = JSON.parse(readFileSync(new URL("../../../../data/stars.json", import.meta.url), "utf8"));
const at = (iso: string): Sky => ({ turn: starTurn(new Date(iso)), moon: moonAt(new Date(iso)), planets: planetsAt(new Date(iso)), figures });
const open = () => false;

test("names the moon, a planet and a constellation", () => {
  const s = at("2026-12-24T07:00Z"); // the night of Dec 23
  assert.equal(lookingUpAt(s, s.moon.at, open), "Moon");
  assert.equal(lookingUpAt(s, s.planets[3].at.clone().applyMatrix4(s.turn), open), "Jupiter");
  const belt = equatorial(84.05, -1.2).applyMatrix4(s.turn);
  assert.equal(lookingUpAt(s, belt, open), "Orion");
});

test("names a planet beside a building, and no figure where the building is what one looks at", () => {
  const s = at("2026-12-24T07:00Z"), jupiter = s.planets[3].at.clone().applyMatrix4(s.turn), belt = equatorial(84.05, -1.2).applyMatrix4(s.turn);
  const beside = jupiter.clone().applyAxisAngle(new Vector3(0, 1, 0), 0.05);
  assert.equal(lookingUpAt(s, beside, (to) => to.equals(beside)), "Jupiter");
  assert.equal(lookingUpAt(s, belt, (to) => to.equals(belt)), null);
  const dawn = at("2026-12-28T13:00Z");
  assert.equal(lookingUpAt(dawn, equatorial(213.92, 19.18).applyMatrix4(dawn.turn), open), "Boötes"); // Arcturus, its outermost star
});

test("names nothing behind a building, below the horizon or on the ground", () => {
  const s = at("2027-01-08T06:00Z"); // new moon, far below
  assert.equal(lookingUpAt(s, s.moon.at, open), null);
  assert.equal(lookingUpAt(s, new Vector3(1, 0, 0), open), null);
  assert.equal(lookingUpAt(at("2026-12-24T07:00Z"), at("2026-12-24T07:00Z").moon.at, () => true), null);
});
