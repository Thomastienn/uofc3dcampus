import assert from "node:assert/strict";
import { test } from "node:test";
import { aheadText, asksNotices, listed, noticeWhen, type NoticesFile } from "./list.ts";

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
  assert.deepEqual([listed(file, "2026-12-25")[1].page, noticeWhen(listed(file, "2026-12-25")[0]), noticeWhen(listed(file, "2026-12-25")[2])], ["https://x.test/b", "Thu, Dec 24 to Mon, Jan 4", "Sun, Jan 10"]);
});

test("those on now keep their page's order, one with no start among them", () => {
  const [first, second, shop] = listed({ ...file, sources: [source("a", [n("closure", "2026-12-24", "2027-01-04"), n("fees", "2026-12-22", "2027-01-06"), n("shop", undefined, "2027-01-04")])] }, "2026-12-25");
  assert.deepEqual([first.title, second.title, shop.title, noticeWhen(shop), aheadText(shop, "2026-12-25")], ["closure", "fees", "shop", "Until Mon, Jan 4", ""]);
});

test("how far off a notice is, and nothing on the days it names", () => {
  const [on, shop, later] = listed(file, "2026-12-25");
  assert.deepEqual([aheadText(shop, "2026-12-24"), aheadText(on, "2027-01-04"), aheadText(later, "2027-01-10"), aheadText(later, "2027-01-07")], ["Tomorrow", "", "Today", "In 3 days"]);
});

test("search asks for the notices by their words, alone first and beside others last", () => {
  for (const q of ["notices", "Announcements", "closed", "closure", "notic"]) assert.equal(asksNotices(q), "first", q);
  assert.equal(asksNotices("bookstore closed"), "last");
  for (const q of ["", "not", "MS 205", "coffee"]) assert.equal(asksNotices(q), null, q);
});
