import assert from "node:assert/strict";
import { test } from "node:test";
import { cancelUrl, emailOk, postBooking, readContact, readMine } from "./visitor.ts";

const good = { bookId: "cs_AbC123", eid: 7556, start: "2026-12-14 10:00:00", end: "2026-12-14 12:00:00", made: "2026-12-11 15:00:00" };

test("readContact tolerates junk", () => {
  assert.deepEqual(readContact('{"fname":" Ada ","lname":"Lovelace","email":"ada@ucalgary.ca","x":1}'), { fname: "Ada", lname: "Lovelace", email: "ada@ucalgary.ca" });
  for (const raw of [null, "", "{", "null", "[]", "42", '{"fname":"Ada"}', '{"fname":1,"lname":"L","email":"e"}']) assert.equal(readContact(raw), null, String(raw));
});

test("readMine keeps good entries and drops junk", () => {
  assert.deepEqual(readMine(JSON.stringify([good, null, 3, { ...good, bookId: "" }, { ...good, eid: "7556" }, { ...good, start: "tomorrow" }, { ...good, made: 1 }, good])), [good, good]);
  for (const raw of [null, "", "{", '{"a":1}', "null"]) assert.deepEqual(readMine(raw), [], String(raw));
});

test("emailOk checks the group's domains, case-blind; none named lets any through", () => {
  assert.ok(emailOk(" Ada@UCalgary.ca ", ["@ucalgary.ca"]));
  assert.ok(!emailOk("ada@gmail.com", ["@ucalgary.ca"]));
  assert.ok(!emailOk("ada@notucalgary.ca", ["@ucalgary.ca"]));
  assert.ok(emailOk("ada@gmail.com", []));
});

test("cancelUrl encodes the id", () => assert.equal(cancelUrl("a b"), "https://workrooms.ucalgary.ca/equipment/cancel?id=a%20b"));

const req = { lid: 1035, gid: 7947, eid: 7556, start: "2026-12-14 10:00:00", end: "2026-12-14 11:00:00", fname: "A", lname: "B", email: "a@ucalgary.ca" };
const answer = (status: number, body: unknown) => (async () => new Response(JSON.stringify(body), { status })) as typeof fetch;

test("postBooking: a fake answer per status, never the real service", async () => {
  assert.deepEqual(await postBooking(req, answer(200, { bookId: "test123", message: "Booking Submitted" })), { ok: true, bookId: "test123" });
  assert.deepEqual(await postBooking(req, answer(409, { error: "You have reached the daily limit." })), { ok: false, error: "You have reached the daily limit.", library: false });
  assert.deepEqual(await postBooking(req, answer(403, { error: "Booking only works from this site." })), { ok: false, error: "Booking only works from this site.", library: false });
  assert.deepEqual(await postBooking(req, answer(502, { error: "The library's booking system did not answer. Try its page." })),
    { ok: false, error: "The library's booking system did not answer. Try its page.", library: true });
  assert.equal((await postBooking(req, answer(200, {}))).ok, false); // no booking id: not booked
  const down = await postBooking(req, (async () => { throw new TypeError("Failed to fetch"); }) as typeof fetch);
  assert.ok(!down.ok && down.library);
});
