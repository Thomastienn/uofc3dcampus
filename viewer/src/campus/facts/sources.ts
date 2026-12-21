// Where a card's facts come from (GLOSSARY.md: source, fact, signal, guess, unknown), listed by Sources.tsx. A card marks only what
// changes a decision: a guess by its wording, and a source past its limit here. The rest waits under Sources. Pure.
import type { Method } from "../../../../schema/findings.ts";

/** One source behind a card; unknown: the source was read and does not say. date: in words, as "read Dec 10, 2026"; note: how a guess was worked out, or method for a signal or guess of the findings. */
export interface FactSource { what: string; kind: "fact" | "signal" | "guess" | "unknown"; source: string; url: string; date: string; note?: string; method?: Method }

const bare = (s: string) => s.trim().replace(/\.$/, "");
/** A method in one plain sentence: how, whether it was tested, and what would make it wrong. */
export const methodSay = (m: Method) =>
  `${bare(m.formula)}; ${m.check ? `tested: ${bare(m.check)}` : "not tested"}; wrong if ${bare(m.wrongIf).replace(/^(wrong )?if /i, "")}.`;

/** Days until a source counts as old. shortcut: all are guesses; change them once it is known how often each list changes. */
export const LIMIT = { hours: 180, sections: 14, dining: 30, dates: 7 };

/** Whether what was true on `date` ("2026-12-10", or a month, "April 2026") is more than `limit` days old; false for a date not understood. */
export const isOld = (date: string, limit: number, now = new Date()) =>
  now.getTime() - Date.parse(/^\d/.test(date) ? date : `1 ${date} UTC`) > limit * 864e5;

/** "2026-12-10" as "read Dec 10, 2026". */
export const readOn = (date: string) =>
  `read ${new Date(`${date}T00:00`).toLocaleDateString("en-CA", { year: "numeric", month: "short", day: "numeric" })}`;
