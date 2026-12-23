// What a card's first line says of a place: open, closing soon or closed, and the state OpenStreetMap's hours give where no
// better source has them. Pure (no DOM, no store).
import type { OpenState } from "./hours/closed.ts";
import { openParts } from "./hours/dining.ts";
import { campusClock, campusIso } from "./hours/hours.ts";
import { osmWeek } from "./osmFacts.ts";

/** Minutes before closing from which a card warns of it: a walk across campus and a coffee. */
const SOON = 60;

/** The line's tone and words; null when nothing is known. */
export function openLook(s: Parameters<typeof openParts>[0], at: Date): { tone: "success" | "warning" | "error"; say: string; when: string } | null {
  const p = openParts(s, at);
  if (!p) return null;
  if (!p.open) return { tone: "error", say: p.state, when: p.when && `· ${p.when}` };
  const left = s.until ? Math.ceil((s.until.getTime() - at.getTime()) / 60e3) : Infinity;
  return left > SOON ? { tone: "success", say: p.state, when: p.when } : { tone: "warning", say: `${s.building ? "Building closes" : "Closes"} in ${left} min`, when: p.when.replace("until", "at") };
}

const DAY = 1440;
/** The state of an OSM opening_hours value (osmWeek) at `at`. closure: whether the university is closed on a day ("2026-12-25"), when only its holiday hours count. */
export function osmState(hours: string, at: Date, closure: (day: string) => boolean): OpenState {
  const w = osmWeek(hours), { day, min } = campusClock(at), none: OpenState = { state: "unknown", until: null };
  /** The spans of the day k from today, in minutes of today; null when not listed. */
  const spans = (k: number) => {
    const say = closure(campusIso(new Date(at.getTime() + k * DAY * 60e3)).slice(0, 10)) ? w?.holidays : w?.week[(day + k + 7) % 7];
    if (!say || say === "Not listed") return null;
    if (!/^\d/.test(say)) return say === "Closed" ? [] : [[k * DAY, Infinity]];
    return say.split(", ").map((x) => {
      const [a, b] = x.split("–").map((t) => +t.slice(0, 2) * 60 + +t.slice(3)), open = k * DAY + a;
      return [open, k * DAY + b + (b <= a ? DAY : 0)]; // past midnight: 18:00–02:00
    });
  };
  const today = spans(0);
  if (!today) return none;
  const later = (m: number) => (m < Infinity ? new Date(at.getTime() + (m - min) * 60e3) : null);
  const open = [...(spans(-1) ?? []), ...today].filter(([a, b]) => min >= a && min < b);
  if (open.length) return { state: "open", until: later(Math.max(...open.map(([, b]) => b))) };
  for (let k = 0; k < 8; k++) {
    const next = (spans(k) ?? []).map(([a]) => a).filter((a) => a > min);
    if (next.length) return { state: "closed", until: later(Math.min(...next)) };
  }
  return { state: "closed", until: null };
}
