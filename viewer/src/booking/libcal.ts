// The library's booking system (Springshare LibCal), spoken to the way its own booking page does. Runs in the Worker
// (worker.ts) and under vite (vite.config.ts), never in the browser: LibCal sends no CORS headers.
import type { Answers } from "./questions.ts";

export const LIBCAL = "https://workrooms.ucalgary.ca";

export interface Slot { eid: number; start: string; end: string; free: boolean }
export interface BookRequest { lid: number; gid: number; eid: number; start: string; end: string; fname: string; lname: string; email: string; answers?: Answers }
export type BookResult = { bookId: string; message: string } | { error: string };

interface RawSlot { itemId: number; start: string; end: string; checksum: string; className?: string }
interface Pending { id: number; eid: number; seat_id: number; gid: number; lid: number; start: string; end: string; checksum: string; options?: string[]; optionChecksums?: string[] }

/** PHP-style form fields: {a: {b: 1}} -> a[b]=1. */
export function form(d: unknown, p = "", out = new URLSearchParams()) {
  if (d && typeof d === "object") for (const [k, v] of Object.entries(d)) form(v, p ? `${p}[${k}]` : k, out);
  else out.append(p, d == null ? "" : String(d));
  return out;
}

/** The library refused or failed; the message is safe to show. */
export class LibraryError extends Error {}

const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#0?39;/g, "'").replace(/&quot;/g, '"').replace(/\s+/g, " ").trim();

/** One visitor's session with LibCal: carries its cookies by hand, as a Worker's fetch keeps none. */
export function session(fetcher: typeof fetch = fetch, site = LIBCAL) {
  const jar = new Map<string, string>();
  return async (path: string, body?: URLSearchParams): Promise<string> => {
    const res = await fetcher(site + path, {
      method: body ? "POST" : "GET",
      body,
      // LibCal answers 403 without a Referer
      headers: { "User-Agent": "Mozilla/5.0", Referer: site + "/reserve/workrooms", "X-Requested-With": "XMLHttpRequest", Cookie: [...jar].map(([k, v]) => `${k}=${v}`).join("; ") },
      redirect: "manual",
    });
    for (const c of res.headers.getSetCookie?.() ?? []) {
      const [kv] = c.split(";"), i = kv.indexOf("=");
      jar.set(kv.slice(0, i).trim(), kv.slice(i + 1).trim());
    }
    const answer = await res.text();
    if (res.ok) return answer;
    // a refused booking (weekly limit, banned email...) comes back as a 4xx with the library's own words
    let said = "";
    try { said = text(String(JSON.parse(answer).error ?? "")); } catch { /* not JSON: an error page */ }
    throw new LibraryError(said || `The library answered ${res.status}.`);
  };
}

const gridBody = (lid: number, gid: number, start: string, end: string) =>
  form({ lid, gid, eid: -1, seat: 0, seatId: 0, zone: 0, start, end, pageIndex: 0, pageSize: 100 });

async function rawGrid(get: ReturnType<typeof session>, lid: number, gid: number, start: string, end: string): Promise<RawSlot[]> {
  return JSON.parse(await get("/spaces/availability/grid", gridBody(lid, gid, start, end))).slots;
}

/** Every slot of a group between two dates (YYYY-MM-DD, end exclusive). Booked and on-hold slots are not free. */
export async function grid(lid: number, gid: number, start: string, end: string, fetcher?: typeof fetch, site?: string): Promise<Slot[]> {
  const slots = await rawGrid(session(fetcher, site), lid, gid, start, end);
  return slots.map((s) => ({ eid: s.itemId, start: s.start, end: s.end, free: !s.className }));
}

const day = (t: string) => t.slice(0, 10);
const nextDay = (d: string) => new Date(Date.parse(d + "T00:00:00Z") + 864e5).toISOString().slice(0, 10);

/** Books one slot as the library's page does: cart, chosen end time, form, submit. The library then emails a link to confirm. */
export async function book(r: BookRequest, fetcher?: typeof fetch): Promise<BookResult> {
  const get = session(fetcher);
  const range = { lid: r.lid, gid: r.gid, start: day(r.start), end: nextDay(day(r.start)) };
  const free = (await rawGrid(get, r.lid, r.gid, range.start, range.end)).filter((s) => s.itemId === r.eid && !s.className);
  const slot = free.find((s) => s.start === r.start);
  // every hour up to the end, before the first is held: a hold left behind would make the visitor's next try say "just taken".
  // Past midnight the grid read here does not say: the library then answers with the end times it offers.
  let end = slot?.end;
  while (end && end < r.end && day(end) === range.start) end = free.find((s) => s.start === end)?.end;
  if (!slot || !end) return { error: "That time was just taken. Pick another." };
  const add = (payload: object) => get("/spaces/availability/booking/add", form({ ...payload, ...range })).then((t) => JSON.parse(t) as { bookings?: Pending[]; limitIssues?: unknown });
  let cart = await add({ add: { eid: r.eid, seat_id: 0, gid: r.gid, lid: r.lid, start: r.start.slice(0, 16), checksum: slot.checksum } });
  let b = cart.bookings?.[0];
  if (!b) return { error: "The library would not hold that time." };
  if (b.end !== r.end) {
    const i = b.options?.indexOf(r.end) ?? -1;
    if (i < 0) return { error: "That end time is not offered for this room." };
    cart = await add({ update: { id: b.id, checksum: b.optionChecksums![i], end: r.end } });
    b = cart.bookings?.[0];
    if (!b || b.end !== r.end) return { error: "The library would not hold that length." };
  }
  const pending = [{ id: b.id, eid: b.eid, seat_id: b.seat_id, gid: b.gid, lid: b.lid, start: b.start, end: b.end, checksum: b.checksum }];
  const times = JSON.parse(await get("/ajax/space/times", form({ patron: "", patronHash: "", returnUrl: "/reserve/workrooms", bookings: pending, method: 11 })));
  if (times.redirect) return { error: "The library asks you to sign in for this room. Book it on the library's page." };
  const sid = /name="session" value="(\d+)"/.exec(times.html ?? "")?.[1];
  if (!sid) return { error: "The library's booking form changed. Book it on the library's page." };
  const answers = r.answers ?? {};
  // a question added since data/bookable.json was read: nobody here has answered it
  if ([...String(times.html).matchAll(/name="(q\d+(?:\[\])?)"/g)].some(([, name]) => !(name in answers)))
    throw new LibraryError("The library asks something new for this room.");
  const body = form({ session: sid, fname: r.fname, lname: r.lname, email: r.email, bookings: JSON.stringify(pending), returnUrl: "/reserve/workrooms", pickupHolds: "", method: 11 });
  for (const [name, given] of Object.entries(answers)) for (const v of given) body.append(name, v);
  const done = JSON.parse(await get("/ajax/space/book", body));
  if (done.error || !done.bookId) return { error: text(String(done.error ?? "The library did not take the booking.")) };
  return { bookId: String(done.bookId), message: text(done.html ?? "") };
}
