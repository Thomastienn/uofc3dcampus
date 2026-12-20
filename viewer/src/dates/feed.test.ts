import assert from "node:assert/strict";
import { test } from "node:test";
import built from "../../../data/academic_dates.json" with { type: "json" };
import worker from "../booking/worker.ts";
import { readIcs } from "../events/read.ts";
import { datesDue, refreshDates, serveDates } from "./feed.ts";

const memory = () => {
  const map = new Map<string, string>();
  return { map, get: async (k: string) => map.get(k) ?? null, put: async (k: string, v: string) => void map.set(k, v) };
};
const PAGE = `<h4 class="minimal-accordion-item-title"><a href="#c">Fall 2030 (late August through December) <span></span></a></h4><div class="minimal-accordion-item-body">
${[["Sept. 3, 2030", "First day of Fall classes"], ["Sept. 12, 2030", "All waitlists cleared. First-come, first-served; no waiting, and a very long line of words to fold — twice, if it must"],
    ["Oct. 14, 2030", "Thanksgiving Day (university closure)"], ["Nov. 10-16, 2030", "Term break (no classes)"], ["Dec. 9, 2030", "Start of Fall final exams"], ["Dec. 19, 2030", "End of Fall final exams"]]
    .map(([d, t]) => `<p><strong>${d}</strong></p><ul><li>${t}</li></ul>`).join("")}</div>`;
const answers = (body: string, status = 200) => (async () => new Response(body, { status })) as typeof fetch;
const at = (path: string) => new URL(`https://x.test${path}`);
const served = async (s?: ReturnType<typeof memory>) => (await serveDates(at("/api/dates"), s)).json();

test("a refresh shows the page's new dates, and a page that fails or changed leaves the last ones", async () => {
  const s = memory();
  await refreshDates(s, answers(PAGE), "2030-08-01 09:00:00");
  const first = await served(s);
  assert.deepEqual([first.fetched, first.terms[0].name], ["2030-08-01", "Fall 2030"]);
  await assert.rejects(refreshDates(s, answers("", 403), "2030-08-02 09:00:00"), /403/);
  await assert.rejects(refreshDates(s, answers("<p>new look</p>"), "2030-08-02 09:00:00"), /academic dates/);
  assert.deepEqual(await served(s), first);
});

test("the dates built in answer with no store, an empty one, or an older copy in it", async () => {
  const old = memory();
  await refreshDates(old, answers(PAGE), "2020-01-01 09:00:00");
  for (const s of [undefined, memory(), old]) assert.equal((await served(s)).fetched, built.fetched);
});

test("the calendar file reads back as the same all-day dates", async () => {
  const s = memory();
  await refreshDates(s, answers(PAGE), "2030-08-01 09:00:00");
  const text = await (await serveDates(at("/api/dates.ics"), s)).text();
  const events = readIcs(text, "x"), day = (ms: number) => new Date(ms - 6 * 3600e3).toISOString().slice(0, 10);
  assert.ok(events.every((e) => e.allDay));
  assert.deepEqual(events.map((e) => [day(e.start), day(e.end), e.title]), [
    ["2030-09-03", "2030-09-04", "First day of Fall classes (Fall 2030)"],
    ["2030-09-12", "2030-09-13", "All waitlists cleared. First-come, first-served; no waiting, and a very long line of words to fold — twice, if it must (Fall 2030)"],
    ["2030-10-14", "2030-10-15", "Thanksgiving Day, university closed"],
    ["2030-11-10", "2030-11-17", "Term break, no classes"],
    ["2030-12-09", "2030-12-20", "Fall final exams (Fall 2030)"]]);
  assert.ok(text.split("\r\n").every((l) => new TextEncoder().encode(l).length <= 75));
  const off = await (await serveDates(at("/api/dates.ics?kind=off"), s)).text();
  assert.equal(readIcs(off, "x").length, 2);
});

test("every date of the committed file has its own id, and keeps it when it moves", async () => {
  const uids = (text: string) => [...text.replace(/\r\n /g, "").matchAll(/^UID:(.*)$/gm)].map((m) => m[1]);
  const all = uids(await (await serveDates(at("/api/dates.ics"), undefined)).text());
  assert.equal(new Set(all).size, all.length);
  const a = memory(), b = memory();
  await refreshDates(a, answers(PAGE), "2030-08-01 09:00:00");
  await refreshDates(b, answers(PAGE.replace("Sept. 3, 2030", "Sept. 4, 2030")), "2030-08-01 09:00:00");
  const of = async (s: typeof a) => uids(await (await serveDates(at("/api/dates.ics"), s)).text());
  assert.deepEqual(await of(a), await of(b));
});

test("the Worker's timer reads the dates about every 6 hours, and serves them", async () => {
  const day = Array.from({ length: 144 }, (_, i) => Date.UTC(2030, 7, 1) + i * 600e3).filter(datesDue);
  assert.deepEqual(day.map((t) => t - day[0]), [0, 37, 74, 111].map((runs) => runs * 600e3));
  const s = memory(), real = globalThis.fetch, asked: string[] = [];
  globalThis.fetch = (async (u: string) => (asked.push(String(u)), new Response(String(u).includes("registrar") ? PAGE : "", { status: String(u).includes("registrar") ? 200 : 503 }))) as typeof fetch;
  try { await worker.scheduled({ scheduledTime: day[0] }, { EVENTS: s }); } catch { /* the occupancy reading has no page here */ }
  finally { globalThis.fetch = real; }
  assert.ok(asked.includes("https://www.ucalgary.ca/registrar/dates"));
  assert.ok(s.map.has("academic_dates"));
  assert.equal((await (await worker.fetch(new Request("https://x.test/api/dates"), { EVENTS: s })).json()).terms[0].name, "Fall 2030");
});
