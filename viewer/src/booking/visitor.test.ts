import assert from "node:assert/strict";
import { test } from "node:test";
import { addMine, loadContact, loadMine, saveContact, cancelUrl, emailOk, inboxFor, phoneOf, postBooking, readContact, readMine } from "./visitor.ts";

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

test("phoneOf: Android, iPhone, iPad posing as a Mac, desktop", () => {
  assert.equal(phoneOf("Mozilla/5.0 (Linux; Android 14; Pixel 8)", 5), "android");
  assert.equal(phoneOf("Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X)", 5), "ios");
  assert.equal(phoneOf("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", 5), "ios");
  assert.equal(phoneOf("Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", 0), null);
  assert.equal(phoneOf("Mozilla/5.0 (Windows NT 10.0; Win64; x64)", 0), null);
});

test("inboxFor: webmail on desktop, the app first on iOS, an intent with web fallback on Android", () => {
  assert.deepEqual(inboxFor(" Ada@UCalgary.ca ", null), { name: "Outlook", href: "https://outlook.office.com/mail/" });
  assert.deepEqual(inboxFor("ada@ucalgary.ca", "ios"), { name: "Outlook", href: "https://outlook.office.com/mail/", app: "ms-outlook://emails/inbox" });
  assert.deepEqual(inboxFor("ada@hotmail.com", "android"), { name: "Outlook",
    href: "intent://emails/inbox#Intent;scheme=ms-outlook;package=com.microsoft.office.outlook;S.browser_fallback_url=https%3A%2F%2Foutlook.live.com%2Fmail%2F;end" });
  assert.deepEqual(inboxFor("ada@gmail.com", "android"), { name: "Gmail", href: "https://mail.google.com/" });
  assert.deepEqual(inboxFor("ada@gmail.com", "ios"), { name: "Gmail", href: "https://mail.google.com/", app: "googlegmail://" });
  assert.equal(inboxFor("ada@hotmail.ca", null)?.href, "https://outlook.live.com/mail/");
  assert.equal(inboxFor("ada@notucalgary.ca", null), null);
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

test("postBooking: with no answer it does not say the booking failed, as it may have gone through", async () => {
  const lost = await postBooking(req, (async () => { throw new TypeError("Failed to fetch"); }) as typeof fetch);
  assert.match(lost.ok ? "" : lost.error, /may have gone through/);
});

test("storage blocked: nothing saved reads as nothing, and saving does not throw after a booking", () => {
  const was = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  Object.defineProperty(globalThis, "localStorage", { configurable: true, get() { throw new DOMException("denied", "SecurityError"); } });
  try {
    assert.equal(loadContact(), null);
    assert.deepEqual(loadMine(), []);
    saveContact({ fname: "A", lname: "B", email: "a@ucalgary.ca" });
    addMine({ bookId: "b1", eid: 1, start: req.start, end: req.end, made: req.start }, req.start);
  } finally {
    if (was) Object.defineProperty(globalThis, "localStorage", was);
    else delete (globalThis as { localStorage?: unknown }).localStorage;
  }
});

test("emailOk: a domain without @ takes addresses at it and under it, not one that only ends alike", () => {
  assert.deepEqual(["a@ucalgary.ca", "a@cpsc.UCalgary.ca", "a@notucalgary.ca"].map((e) => emailOk(e, ["ucalgary.ca"])), [true, true, false]);
});
