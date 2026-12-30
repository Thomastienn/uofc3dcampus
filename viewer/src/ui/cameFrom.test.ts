import assert from "node:assert/strict";
import { test } from "node:test";
import { holds, leadsBack, opens, same, type Selected } from "./cameFrom.ts";

const building = (id: string) => ({ id, name: id, floors: [] });
const room = (b: string, name: string) => ({ b, bName: b, f: `${b}-06`, level: "06", room: name });
const pins = (q: string) => ({ q, spots: [] });
const at = (x: Partial<Selected> = {}): Selected => ({ place: null, shown: null, building: null, ...x });
const from = (to: Selected) => ({ cards: "course", before: at(), to, outer: null });

test("a pick opens something, a close or another floor does not", () => {
  const ict = building("ICT"), office = room("ICT", "655");
  assert.ok(opens(at(), at({ building: ict, place: office })));
  assert.ok(opens(at({ building: ict }), at({ building: building("ICT") })), "the same building picked again");
  assert.ok(!opens(at({ building: ict, place: office }), at({ building: ict })));
  assert.ok(!opens(at({ building: ict }), at()));
  assert.ok(!opens(at({ shown: pins("food") }), at({ shown: pins("food") })), "the pins listed in another order");
});

test("Back leads to the card from the room opened there, and from its building once the room is closed", () => {
  const ict = building("ICT"), office = from(at({ building: ict, place: room("ICT", "655") }));
  assert.ok(leadsBack(office, office.to));
  assert.ok(leadsBack(office, at({ building: ict })));
});

test("a route's end leads back to a list opened over nothing, or over a card, and not when something was picked meanwhile", () => {
  const ict = building("ICT"), card = at({ building: ict, place: room("ICT", "655") });
  assert.ok(same(at(), at()));
  assert.ok(same(card, at({ building: building("ICT"), place: room("ICT", "655") })), "the same room picked again");
  assert.ok(!same(at(), at({ building: ict })) && !same(card, at({ building: ict })));
});

test("another room of the building closes first; another building forgets the card", () => {
  const ict = building("ICT"), office = from(at({ building: ict, place: room("ICT", "655") }));
  const next = at({ building: ict, place: room("ICT", "654") }), away = at({ building: building("MS"), place: room("MS", "205") });
  assert.ok(!leadsBack(office, next) && holds(office, next));
  assert.ok(!holds(office, away));
  assert.ok(!holds(office, at()));
});

test("pins opened from a card: one of them closes first, then the pins lead back", () => {
  const clubs = from(at({ shown: pins("club") })), one = at({ shown: pins("club"), building: building("MSC"), place: room("MSC", "270") });
  assert.ok(!leadsBack(clubs, one) && holds(clubs, one));
  assert.ok(leadsBack(clubs, at({ shown: pins("club") })));
});
