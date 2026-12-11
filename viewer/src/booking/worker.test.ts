import assert from "node:assert/strict";
import { test } from "node:test";
import { checkBook, handle } from "./worker.ts";

const SLOT = { itemId: 9580, start: "2026-12-14 10:00:00", end: "2026-12-14 11:00:00", checksum: "c1" };
const PENDING = { id: 1, eid: 9580, seat_id: 0, gid: 2456, lid: 1035, start: SLOT.start, end: SLOT.end, checksum: "p1", options: [SLOT.end, "2026-12-14 12:00:00"], optionChecksums: ["o1", "o2"] };

/** A fake LibCal: answers by path, records each call's body and cookie. */
function libcal(over: Record<string, () => Response> = {}) {
  const calls: { path: string; body: URLSearchParams; cookie: string }[] = [];
  const answers: Record<string, () => Response> = {
    "/spaces/availability/grid": () => Response.json({ slots: [SLOT, { ...SLOT, start: "2026-12-14 11:00:00", end: "2026-12-14 12:00:00", className: "s-lc-eq-checkout" }] }),
    "/spaces/availability/booking/add": () => {
      const update = calls.at(-1)!.body.get("update[end]");
      return Response.json({ bookings: [update ? { ...PENDING, end: update, checksum: "p2" } : PENDING] }, { headers: { "Set-Cookie": "lc=abc; path=/" } });
    },
    "/ajax/space/times": () => Response.json({ html: '<input type="hidden" id="session" name="session" value="42">' }),
    "/ajax/space/book": () => Response.json({ bookId: "b1", html: "<h1>Booking Submitted</h1> click the link in the email" }),
    ...over,
  };
  const fetcher = (async (url: string, init: RequestInit) => {
    const path = new URL(url).pathname;
    calls.push({ path, body: new URLSearchParams(init.body as URLSearchParams), cookie: String((init.headers as Record<string, string>).Cookie) });
    return answers[path]();
  }) as typeof fetch;
  return { calls, fetcher };
}

const ORIGIN = "https://campus.example";
const BOOK = { lid: 1035, gid: 2456, eid: 9580, start: SLOT.start, end: "2026-12-14 12:00:00", fname: "Ada", lname: "Lovelace", email: "ada@ucalgary.ca" };
const post = (body: unknown, origin = ORIGIN) =>
  new Request(ORIGIN + "/api/booking/book", { method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body: JSON.stringify(body) });

test("grid: free unless the library marks the slot", async () => {
  const { fetcher } = libcal();
  const res = await handle(new Request(ORIGIN + "/api/booking/grid?lid=1035&gid=2456&start=2026-12-14&end=2026-12-15"), fetcher);
  assert.deepEqual((await res.json()).slots.map((s: { free: boolean }) => s.free), [true, false]);
  assert.match(res.headers.get("Cache-Control")!, /max-age=60/);
});

test("grid: refuses odd queries and long ranges", async () => {
  for (const q of ["lid=x&gid=1&start=2026-12-14&end=2026-12-15", "lid=1&gid=1&start=2026-12-14&end=2027-01-15"])
    assert.equal((await handle(new Request(`${ORIGIN}/api/booking/grid?${q}`), libcal().fetcher)).status, 400);
});

test("book: cart, longer end, form, submit; cookies carried; the library's id returned", async () => {
  const { calls, fetcher } = libcal();
  const res = await handle(post(BOOK), fetcher);
  assert.deepEqual(await res.json(), { bookId: "b1", message: "Booking Submitted click the link in the email" });
  assert.deepEqual(calls.map((c) => c.path), ["/spaces/availability/grid", "/spaces/availability/booking/add", "/spaces/availability/booking/add", "/ajax/space/times", "/ajax/space/book"]);
  assert.equal(calls[1].body.get("add[checksum]"), "c1");
  assert.equal(calls[2].body.get("update[checksum]"), "o2");
  const sent = calls[4].body;
  assert.equal(sent.get("session"), "42");
  assert.equal(sent.get("email"), "ada@ucalgary.ca");
  assert.equal(JSON.parse(sent.get("bookings")!)[0].end, BOOK.end);
  assert.equal(calls[4].cookie, "lc=abc");
});

test("book: a taken slot is refused before anything is held", async () => {
  const { calls, fetcher } = libcal();
  const res = await handle(post({ ...BOOK, start: "2026-12-14 11:00:00" }), fetcher);
  assert.equal(res.status, 409);
  assert.equal(calls.length, 1);
});

test("book: the library's refusal reaches the visitor in its words", async () => {
  const { fetcher } = libcal({ "/ajax/space/book": () => Response.json({ error: "<p>You have exceeded the weekly limit</p>" }, { status: 400 }) });
  const res = await handle(post(BOOK), fetcher);
  assert.equal(res.status, 502);
  assert.equal((await res.json()).error, "You have exceeded the weekly limit");
});

test("book: other sites cannot book through the proxy", async () => {
  const { calls, fetcher } = libcal();
  assert.equal((await handle(post(BOOK, "https://evil.example"), fetcher)).status, 403);
  assert.equal(calls.length, 0);
});

test("checkBook: names, email and times are required", () => {
  assert.equal(typeof checkBook(BOOK), "object");
  assert.equal(typeof checkBook({ ...BOOK, email: "nope" }), "string");
  assert.equal(typeof checkBook({ ...BOOK, fname: " " }), "string");
  assert.equal(typeof checkBook({ ...BOOK, end: BOOK.start }), "string");
  assert.equal(typeof checkBook({ ...BOOK, eid: "1; drop" }), "string");
});
