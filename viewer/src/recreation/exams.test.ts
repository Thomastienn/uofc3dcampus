import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import type { PoiRef, RoomRef } from "../ui/store.ts";
import { bookedAt, examRoom, examSources, PLACES } from "./exams.ts";
import { readCalendar, type Recreation } from "./read.ts";
import { URLS } from "./rooms.ts";

// rows as the schedule pages write them (read Dec 17, 2026)
const row = (start: string, end: string, what: string, where: string) =>
  `['feed7971','Normal',false,128,false,new Date(${start}),new Date(${end}),59400000,'${what}','','${where}',['null'],2,2,null,null,{},'J+MG==']`;
const GYMS = `dxo.CreateAppointments([${[
  row("2026,11,17,6,0,0,0", "2026,11,17,22,30,0,0", "Exams", "Red Gym"), row("2026,11,18,6,0,0,0", "2026,11,18,21,30,0,0", "Exams", "Red Gym"),
  row("2026,11,19,8,0,0,0", "2026,11,19,20,30,0,0", "CLOSED - Exam Take-Down", "Red Gym"),
  row("2026,11,17,10,0,0,0", "2026,11,17,12,0,0,0", "Women\\'s Camp", "Jack Simpson Gym")].join()}]);`;
const STUDIOS = `dxo.CreateAppointments([${row("2026,11,18,6,0,0,0", "2026,11,18,9,30,0,0", "Exams", "Aux Gym - KNA 117")}]);`;
const at = (iso: string) => new Date(`${iso}-06:00`), read = at("2026-12-17T12:00").getTime();
const data: Recreation = { gyms: { at: read, ...readCalendar("gyms", GYMS) }, studios: { at: read, ...readCalendar("studios", STUDIOS) }, skating: null, track: null, pool: null };

test("only exam bookings are read, in Calgary time", () => {
  assert.deepEqual(data.gyms!.bookings.map((b) => [b.room, new Date(b.start).toISOString()]), [["110", "2026-12-17T12:00:00.000Z"], ["110", "2026-12-18T12:00:00.000Z"]]);
});

test("a card says until when, else the next booking, else nothing", () => {
  assert.equal(bookedAt(data, "110", at("2026-12-17T12:00")), "until 22:30");
  assert.equal(bookedAt(data, "110", at("2026-12-17T22:30")), "· Tomorrow 06:00–21:30");
  assert.equal(bookedAt(data, "117", at("2026-12-18T05:00")), "· Today 06:00–09:30");
  assert.equal(bookedAt(data, "110", at("2026-12-19T09:00")), undefined);
  assert.equal(bookedAt(null, "110", at("2026-12-17T12:00")), undefined);
  assert.equal(bookedAt({ ...data, gyms: null }, "110", at("2026-12-17T12:00")), undefined);
});

test("the four rooms, as a map place or a room, and no other", () => {
  const places = JSON.parse(readFileSync(new URL("../../../data/places.json", import.meta.url), "utf8")).places as { id: string; b: string; room: string }[];
  for (const [id, room] of Object.entries(PLACES)) assert.deepEqual(places.filter((p) => p.id === id).map((p) => [p.b, p.room]), [["KNA", room]]);
  const spot = (b: string, room: string) => ({ b, bName: "", f: `${b}/F01`, level: "01", room }) as RoomRef;
  assert.equal(examRoom(spot("KNA", "110")), "110");
  assert.equal(examRoom(spot("MS", "110")), undefined);
  assert.equal(examRoom({ kind: "gym", name: "Gold Gym", sub: "", x: 0, z: 0, placeId: "gold-gym-kna" } as PoiRef), "109");
  assert.equal(examRoom({ kind: "gym", name: "Jack Simpson Gym", sub: "", x: 0, z: 0, placeId: "jack-simpson-gym-knb" } as PoiRef), undefined);
});

test("the schedule is a source only when the card shows a booking", () => {
  const now = at("2026-12-17T12:00");
  assert.deepEqual(examSources(data, "117", now).map((s) => s.url), ["https://www.ucalgary.ca/registrar/grades-and-exams/exams", URLS.studios]);
  assert.equal(examSources(data, "163", now).length, 1);
  assert.equal(examSources(null, "110", now).length, 1);
});
