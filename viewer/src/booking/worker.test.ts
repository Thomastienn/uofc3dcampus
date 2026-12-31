import assert from "node:assert/strict";
import { test } from "node:test";
import library from "../../../data/bookable.json" with { type: "json" };
import type { LibGroup } from "./match.ts";
import { checkBook, handle } from "./worker.ts";

/** Groups the library has now: one booked with a name and address alone, and two of another library. */
const W = library.groups.find((g) => `${g.form?.required}` === "fname,lname,email")!, [U, V] = library.groups.filter((g) => g.lid !== W.lid);

const SLOT = { itemId: 9580, start: "2026-12-14 10:00:00", end: "2026-12-14 11:00:00", checksum: "c1" };
const PENDING = { id: 1, eid: 9580, seat_id: 0, gid: W.gid, lid: W.lid, start: SLOT.start, end: SLOT.end, checksum: "p1", options: [SLOT.end, "2026-12-14 12:00:00"], optionChecksums: ["o1", "o2"] };

/** A fake LibCal: answers by path, records each call's body and cookie. */
function libcal(over: Record<string, () => Response> = {}) {
  const calls: { path: string; body: URLSearchParams; cookie: string }[] = [];
  const answers: Record<string, () => Response> = {
    "/spaces/availability/grid": () => Response.json({ slots: [SLOT, { ...SLOT, start: SLOT.end, end: "2026-12-14 12:00:00" }, { ...SLOT, start: "2026-12-14 12:00:00", end: "2026-12-14 13:00:00", className: "s-lc-eq-checkout" }] }),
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
const BOOK = { lid: W.lid, gid: W.gid, eid: 9580, start: SLOT.start, end: "2026-12-14 12:00:00", fname: "Ada", lname: "Lovelace", email: "ada@ucalgary.ca" };
const post = (body: unknown, origin = ORIGIN) =>
  new Request(ORIGIN + "/api/booking/book", { method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body: JSON.stringify(body) });

const NOW = "2026-12-11 15:00:00";
/** The grid route; each test uses its own range, as the Worker's cache outlives a test. */
const gridAt = (q: string, fetcher: typeof fetch) => handle(new Request(`${ORIGIN}/api/booking/grid?${q}`), fetcher, NOW);
const libraryCalls = (calls: { path: string }[]) => calls.filter((c) => c.path === "/spaces/availability/grid").length;

test("grid: free unless the library marks the slot", async () => {
  const { fetcher } = libcal();
  const res = await gridAt(`lid=${W.lid}&gid=${W.gid}&start=2026-12-14&end=2026-12-15`, fetcher);
  assert.deepEqual((await res.json()).slots.map((s: { free: boolean }) => s.free), [true, true, false]);
  assert.match(res.headers.get("Cache-Control")!, /max-age=60/);
});

test("grid: refuses odd queries, long ranges, unknown groups and days outside the bookable week", async () => {
  for (const q of [`lid=x&gid=${W.gid}&start=2026-12-14&end=2026-12-15`, `lid=${W.lid}&gid=${W.gid}&start=2026-12-14&end=2027-01-15`,
    `lid=${W.lid}&gid=1&start=2026-12-14&end=2026-12-15`, `lid=${U.lid}&gid=${W.gid}&start=2026-12-14&end=2026-12-15`,
    `lid=${W.lid}&gid=${W.gid}&start=2027-03-01&end=2027-03-02`, `lid=${W.lid}&gid=${W.gid}&start=2026-12-01&end=2026-12-02`])
    assert.equal((await gridAt(q, libcal().fetcher)).status, 400, q);
});

test("grid: one library call a minute per range, whatever else the query holds; requests at once share it", async () => {
  const { calls, fetcher } = libcal();
  const q = `lid=${U.lid}&gid=${U.gid}&start=2026-12-11&end=2026-12-18`;
  const [a, b] = await Promise.all([gridAt(q, fetcher), gridAt(q, fetcher)]);
  await gridAt(q + "&junk=1", fetcher);
  assert.equal(libraryCalls(calls), 1);
  assert.deepEqual(await a.json(), await b.json());
});

test("grid: a failed read is not kept", async () => {
  let fail = true;
  const { calls, fetcher } = libcal({ "/spaces/availability/grid": () => (fail ? new Response("down", { status: 503 }) : Response.json({ slots: [SLOT] })) });
  const q = `lid=${V.lid}&gid=${V.gid}&start=2026-12-11&end=2026-12-18`;
  assert.equal((await gridAt(q, fetcher)).status, 502);
  fail = false;
  assert.equal((await gridAt(q, fetcher)).status, 200);
  assert.equal(libraryCalls(calls), 2);
});

test("grid: a booking made here drops its group's kept times", async () => {
  const { calls, fetcher } = libcal();
  const q = `lid=${W.lid}&gid=${W.gid}&start=2026-12-13&end=2026-12-20`;
  await gridAt(q, fetcher);
  await handle(post(BOOK), fetcher, NOW);
  await gridAt(q, fetcher);
  assert.equal(libraryCalls(calls), 3); // read, the booking's own check, read again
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
  const res = await handle(post({ ...BOOK, start: "2026-12-14 12:00:00", end: "2026-12-14 13:00:00" }), fetcher);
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

test("book: a JSON null body is a bad request, not a library failure", async () => {
  const { calls, fetcher } = libcal();
  assert.equal((await handle(post(null), fetcher)).status, 400);
  assert.equal(calls.length, 0);
});

test("book: a group the library does not list never reaches it", async () => {
  const { calls, fetcher } = libcal();
  assert.equal((await handle(post({ ...BOOK, gid: 1 }), fetcher)).status, 400);
  assert.equal(calls.length, 0);
});

test("book: two hours with the second taken are refused before anything is held", async () => {
  const taken = { ...SLOT, start: SLOT.end, end: BOOK.end, className: "s-lc-eq-checkout" };
  const { calls, fetcher } = libcal({ "/spaces/availability/grid": () => Response.json({ slots: [SLOT, taken] }) });
  assert.equal((await handle(post(BOOK), fetcher)).status, 409);
  assert.deepEqual(calls.map((c) => c.path), ["/spaces/availability/grid"]);
});

test("book: an hour past midnight, which the start day's grid does not list, is left to the library", async () => {
  const start = "2026-12-14 23:00:00", end = "2026-12-15 01:00:00", late = { ...SLOT, start, end: "2026-12-15 00:00:00" };
  const held = [{ ...PENDING, start, end: late.end, options: [late.end, end] }, { ...PENDING, start, end }];
  const { fetcher } = libcal({
    "/spaces/availability/grid": () => Response.json({ slots: [late] }),
    "/spaces/availability/booking/add": () => Response.json({ bookings: [held.shift()] }),
  });
  assert.equal((await handle(post({ ...BOOK, start, end }), fetcher)).status, 200);
});

test("checkBook: names, email and times are required", () => {
  assert.equal(typeof checkBook(BOOK), "object");
  assert.equal(typeof checkBook({ ...BOOK, email: "nope" }), "string");
  assert.equal(typeof checkBook({ ...BOOK, fname: " " }), "string");
  assert.equal(typeof checkBook({ ...BOOK, end: BOOK.start }), "string");
  assert.equal(typeof checkBook({ ...BOOK, eid: "1; drop" }), "string");
});

/** A group with questions of its own, and an answer to each. */
const Q = (library.groups as LibGroup[]).find((g) => g.form?.questions?.some((q) => q.kind === "checkbox"))!;
const answers = Object.fromEntries(Q.form!.questions!.map((q) => [q.name, [q.options[0] ?? "Thesis"]]));
const asking = (names: string[]) => ({ "/ajax/space/times": () => Response.json({ html: `<input name="session" value="42">${names.map((n) => `<input name="${n}">`).join("")}<input name="Zip" required>` }) });

test("book: the group's questions go to the library with their answers, and nothing it does not ask", async () => {
  const { calls, fetcher } = libcal(asking(Object.keys(answers)));
  const res = await handle(post({ ...BOOK, lid: Q.lid, gid: Q.gid, answers: { ...answers, Zip: ["T2N"] } }), fetcher);
  assert.equal(res.status, 200);
  const sent = calls.at(-1)!.body;
  for (const [name, a] of Object.entries(answers)) assert.deepEqual(sent.getAll(name), a);
  assert.equal(sent.has("Zip"), false);
});

test("book: an unanswered question is refused before the library is asked", async () => {
  const { calls, fetcher } = libcal();
  assert.equal((await handle(post({ ...BOOK, lid: Q.lid, gid: Q.gid }), fetcher)).status, 400);
  assert.equal(calls.length, 0);
});

test("book: a question we have not read stops the booking and points to the library's page", async () => {
  const { calls, fetcher } = libcal(asking(["q999"]));
  assert.equal((await handle(post(BOOK), fetcher)).status, 502);
  assert.ok(!calls.some((c) => c.path === "/ajax/space/book"));
});

test("engineering's rooms: free times come from its own site, and a booking is refused before it is asked", async () => {
  const E = (library.groups as LibGroup[]).find((g) => g.site)!, hosts: string[] = [];
  const fetcher = (async (url: string) => (hosts.push(new URL(url).origin), Response.json({ slots: [SLOT] }))) as unknown as typeof fetch;
  assert.equal((await gridAt(`lid=${E.lid}&gid=${E.gid}&start=2026-12-14&end=2026-12-15`, fetcher)).status, 200);
  assert.equal((await handle(post({ ...BOOK, lid: E.lid, gid: E.gid }), fetcher)).status, 400);
  assert.deepEqual(hosts, [E.site]);
});
