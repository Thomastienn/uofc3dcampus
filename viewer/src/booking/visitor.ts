// The visitor's side of booking: name and email, asked once, and the bookings made in this browser, both kept in
// localStorage only. Booking ids never leave it: never log them, never send them anywhere. No React, tests under node.
import { recall, remember } from "../ui/settings/labels.ts";
import type { BookRequest } from "./libcal.ts";

export interface Contact { fname: string; lname: string; email: string }
/** A booking made here; made is Calgary time (slots.ts calgaryNow). */
export interface Mine { bookId: string; eid: number; start: string; end: string; made: string }

const CONTACT_KEY = "campusfinder.booking.contact", MINE_KEY = "campusfinder.bookings";
const TIME = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/;
const str = (v: unknown) => (typeof v === "string" ? v.trim() : "");

/** The library's cancel page for a booking. */
export const cancelUrl = (bookId: string) => `https://workrooms.ucalgary.ca/equipment/cancel?id=${encodeURIComponent(bookId)}`;

/** Saved contact; null for none or junk. */
export function readContact(raw: string | null): Contact | null {
  try {
    const o = JSON.parse(raw ?? "") as Record<string, unknown> | null;
    const c = { fname: str(o?.fname), lname: str(o?.lname), email: str(o?.email) };
    return c.fname && c.lname && c.email ? c : null;
  } catch {
    return null;
  }
}

/** Saved bookings; junk entries are dropped, the rest kept. */
export function readMine(raw: string | null): Mine[] {
  let a: unknown;
  try {
    a = JSON.parse(raw ?? "[]");
  } catch {
    return [];
  }
  if (!Array.isArray(a)) return [];
  return a.filter((b): b is Mine => !!b && typeof b === "object" && typeof b.bookId === "string" && b.bookId !== ""
    && Number.isInteger(b.eid) && TIME.test(b.start) && TIME.test(b.end) && typeof b.made === "string");
}

/** The email ends in one of the group's domains ("@ucalgary.ca", or "ucalgary.ca" with those under it); any email does when the group names none. */
export const emailOk = (email: string, domains: string[]) =>
  !domains.length || domains.some((d) => (d.startsWith("@") ? [d] : ["@" + d, "." + d]).some((end) => email.trim().toLowerCase().endsWith(end.toLowerCase())));

export type Phone = "android" | "ios" | null;
/** iPadOS says Macintosh; only its touch points tell it apart. */
export const phoneOf = (ua: string, touchPoints: number): Phone =>
  /Android/.test(ua) ? "android" : /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touchPoints > 1) ? "ios" : null;

// web: the webmail. ios: the app's own link. android: the app's package, opened through an intent link that falls back
// to web in the browser itself (Gmail has none: mail.google.com is an Android App Link to it).
const OUTLOOK = { name: "Outlook", ios: "ms-outlook://emails/inbox", android: "com.microsoft.office.outlook" };
const INBOXES: [string[], { name: string; web: string; ios: string; android?: string }][] = [
  [["ucalgary.ca"], { ...OUTLOOK, web: "https://outlook.office.com/mail/" }],
  [["outlook.com", "outlook.ca", "hotmail.com", "hotmail.ca", "live.com", "live.ca", "msn.com"], { ...OUTLOOK, web: "https://outlook.live.com/mail/" }],
  [["gmail.com", "googlemail.com"], { name: "Gmail", web: "https://mail.google.com/", ios: "googlegmail://" }],
];
/** Where the library's confirm link waits: the mail app on a phone, else webmail; null for a domain we do not know.
 *  app: try this first and go to href only when nothing opens (iOS links cannot fall back by themselves). */
export function inboxFor(email: string, phone: Phone): { name: string; href: string; app?: string } | null {
  const domain = email.trim().toLowerCase().split("@").pop() ?? "";
  const box = INBOXES.find(([ds]) => ds.includes(domain))?.[1];
  if (!box) return null;
  if (phone === "ios") return { name: box.name, href: box.web, app: box.ios };
  if (phone === "android" && box.android) {
    const [scheme, path] = box.ios.split("://");
    return { name: box.name, href: `intent://${path}#Intent;scheme=${scheme};package=${box.android};S.browser_fallback_url=${encodeURIComponent(box.web)};end` };
  }
  return { name: box.name, href: box.web };
}

export const loadContact = () => readContact(recall(CONTACT_KEY));
export const saveContact = (c: Contact) => remember(CONTACT_KEY, JSON.stringify(c));
export const loadMine = () => readMine(recall(MINE_KEY));
/** Adds b and drops bookings that have ended by now. */
export const addMine = (b: Mine, now: string) => remember(MINE_KEY, JSON.stringify([...loadMine().filter((x) => x.end > now), b]));

export type BookOutcome = { ok: true; bookId: string } | { ok: false; error: string; library: boolean };
/** POSTs a booking to the proxy. 400/403/409 carry words to show as they are; on 502 or no answer the outcome
 *  says to offer the library's own page (library: true). */
export async function postBooking(body: BookRequest, fetcher: typeof fetch = (...a) => fetch(...a)): Promise<BookOutcome> {
  let r: Response;
  try {
    r = await fetcher("/api/booking/book", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  } catch {
    return { ok: false, error: "The booking service did not answer, so the booking may have gone through. Check your email for the library's link before you book again.", library: true };
  }
  const j = (await r.json().catch(() => ({}))) as { bookId?: unknown; error?: unknown };
  if (r.ok && typeof j.bookId === "string" && j.bookId) return { ok: true, bookId: j.bookId };
  const error = typeof j.error === "string" && j.error ? j.error : `The booking service answered ${r.status}.`;
  return { ok: false, error, library: ![400, 403, 409].includes(r.status) };
}
