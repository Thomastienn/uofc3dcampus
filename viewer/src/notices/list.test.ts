import assert from "node:assert/strict";
import { test } from "node:test";
import { asksNotices, listed, noticeSay, noticeWhen, type NoticesFile } from "./list.ts";

const n = (title: string, from: string | undefined, to: string, place?: string) => ({ title, text: "", from, to, place });
const source = (id: string, notices: ReturnType<typeof n>[]) => ({ id, name: id, page: `https://x.test/${id}`, read: "2026-12-25", notices });
const file = { formatVersion: 1, hours: {}, sources: [source("a", [n("later", "2027-01-10", "2027-01-10"), n("on", "2026-12-24", "2027-01-04")]), source("b", [n("over", "2026-12-01", "2026-12-24"), n("shop", "2026-12-25", "2027-01-04", "shop-msc")])] } as unknown as NoticesFile;

test("notices in force or ahead, soonest first, to the end of their last day", () => {
  const titles = (today: string, place?: string) => listed(file, today, place).map((x) => x.title);
  assert.deepEqual(titles("2026-12-25"), ["on", "shop", "later"]);
  assert.deepEqual(titles("2027-01-04"), ["on", "shop", "later"]);
  assert.deepEqual(titles("2027-01-05"), ["later"]);
  assert.deepEqual(titles("2026-12-25", "shop-msc"), ["shop"]);
  assert.deepEqual(listed(null, "2026-12-25"), []);
  assert.deepEqual(listed(file, "2026-12-25")[1].page, "https://x.test/b");
});

test("those on now keep their page's order, one with no start among them", () => {
  const [first, second, shop] = listed({ ...file, sources: [source("a", [n("closure", "2026-12-24", "2027-01-04"), n("fees", "2026-12-22", "2027-01-06"), n("shop", undefined, "2027-01-04")])] }, "2026-12-25");
  assert.deepEqual([first.title, second.title, shop.title, noticeWhen(shop, "2026-12-25")], ["closure", "fees", "shop", "Until Mon, Jan 4"]);
});

test("one line says when a notice matters: until when, when things open again, or from when", () => {
  const when = (from: string | undefined, to: string, today: string, reopens?: string) => noticeWhen({ title: "", text: "", from, to, reopens }, today);
  assert.equal(when("2026-12-24", "2027-01-04", "2026-12-20", "2027-01-04"), "From Thu, Dec 24, reopens Mon, Jan 4");
  assert.equal(when("2026-12-24", "2027-01-04", "2026-12-24", "2027-01-04"), "From today, reopens Mon, Jan 4");
  assert.equal(when("2026-12-24", "2027-01-04", "2026-12-25", "2027-01-04"), "Reopens Mon, Jan 4");
  assert.equal(when("2026-12-24", "2027-01-04", "2027-01-04", "2027-01-04"), "Reopens today");
  assert.equal(when("2026-12-24", "2027-01-05", "2027-01-05", "2027-01-04"), "Until today", "opened yesterday, and something is still named today");
  assert.equal(when("2026-12-24", "2026-12-30", "2026-12-25"), "Until Wed, Dec 30");
  assert.deepEqual([when("2027-01-15", "2027-01-15", "2026-12-25"), when("2027-01-15", "2027-01-15", "2027-01-15")], ["Fri, Jan 15", "Today"]);
});

test("a title does not say Upcoming, and the text does not say the title again", () => {
  const say = (title: string, text: string) => Object.values(noticeSay({ title, text, to: "" }));
  assert.deepEqual(say("Upcoming campus closure", "The university will be closed."), ["Campus closure", "The university will be closed."]);
  assert.deepEqual(say("Upcoming scheduled outage of X", "Please note."), ["Outage of X", "Please note."]);
  assert.deepEqual(say("The shop is closed", "The shop is closed. We reopen."), ["The shop is closed", "We reopen."]);
  assert.deepEqual(say("The gym is closed", "The gym is closed from Dec 24."), ["The gym is closed", "The gym is closed from Dec 24."]);
});

test("search asks for the notices by their words, alone first and beside others last", () => {
  for (const q of ["notices", "Announcements", "closed", "closure", "notic"]) assert.equal(asksNotices(q), "first", q);
  assert.equal(asksNotices("bookstore closed"), "last");
  for (const q of ["", "not", "MS 205", "coffee", "parking close to the oval"]) assert.equal(asksNotices(q), null, q);
});
