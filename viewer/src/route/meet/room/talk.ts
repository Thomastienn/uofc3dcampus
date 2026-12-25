// What a phone and a meeting's room (room.ts, in the Worker) say to each other, and the limits both keep to. No DOM, no app data: the Worker loads it.

/** What can be met at: its id, and the kinds of place it is (search.ts ofKind). one: "No café you can both reach…". */
export const KINDS = [
  { id: "food", label: "Food", one: "food outlet", kinds: ["food", "cafe"] },
  { id: "coffee", label: "Coffee", one: "café", kinds: ["cafe"] },
  { id: "study", label: "Study", one: "study spot", kinds: ["study"] },
  { id: "seat", label: "Any seat", one: "seat", kinds: ["study", "bench"] },
] as const;
export type KindId = (typeof KINDS)[number]["id"];
export const kindOf = (k: unknown): KindId | null => KINDS.find((x) => x.id === k)?.id ?? null;

/** People who share, and everyone with the link open, those who only watch too. */
export const MAX_PEOPLE = 8, MAX_OPEN = 24;
/** ms a room lasts: then all of it is deleted. */
export const LASTS = 2 * 3_600_000;
export const NAME_MAX = 24;
/** Longest text of a place (camera/placeText.ts): the longest name with its spot is about 100. */
const LONG = 160;
/** m from the middle of campus a position may be: about twice as far as the farthest building. */
const FAR = 5000;
/** A meeting's id, and the secret a phone is known by in it: 128 bits, as nobody may guess either. */
export const SECRET = /^[\w-]{22}$/;
export const ROOM = /^\/api\/meet\/([\w-]{22})$/;

/** Why the room ends the talk (WebSocket close codes): it is over or never was; it has no room for one more. */
export const OVER = 4404, FULL = 4429;

/** A position in world metres. still: a place picked by hand, which does not move with its person. */
export interface At { x: number; z: number; floor: string | null; still: boolean }
/** Someone who shares. n: 1 to MAX_PEOPLE, theirs for as long as they are in. pos: null while they are not on campus. at: when they were last heard of (the room's clock). */
export interface Someone { n: number; name: string; pos: At | null; at: number }
/** rev goes up each time the place to meet has to be found again; pickRev: the one `pick` was found for. hand: picked by someone, so it stays. */
export interface Meet { kind: KindId; pick: string | null; hand: boolean; rev: number; pickRev: number; until: number }
/** What everyone is told after every change. now: the room's clock. you: which one this phone is. watching: how many have it open but do not share.
 *  said: to one phone alone, that its person is out, or that there is no place for them. */
export interface News extends Meet { now: number; people: Someone[]; you: number | null; watching: number; said?: "left" | "full" }

/** What a phone may say. out: takes its person out, on a new line too. in: shares from now on, or is back, without a `pos` until its first fix. pos: null for "not on campus". pick without `hand`: the place it found for `rev`. */
export type Say =
  | { t: "in"; key: string; name: string; pos?: At | null }
  | { t: "at"; pos: At | null }
  | { t: "out"; key: string }
  | { t: "kind"; kind: KindId }
  | { t: "pick"; pick: string; rev: number; hand: boolean };

/** A name as shown: one line, no control or direction characters. */
export const cleanName = (s: unknown) => (typeof s === "string" ? [...s.replace(/[\p{C}\p{Z}\s]+/gu, " ").trim()].slice(0, NAME_MAX).join("").trim() : "");

const num = (v: unknown): v is number => typeof v === "number" && Math.abs(v) <= FAR;
/** undefined: not a position. */
function readAt(v: unknown): At | null | undefined {
  if (v === null) return null;
  const { x, z, floor, still } = (v ?? {}) as Record<string, unknown>;
  if (!num(x) || !num(z)) return undefined;
  const round = (m: number) => Math.round(m * 10) / 10;
  return { x: round(x), z: round(z), floor: typeof floor === "string" && /^[\w-]{1,16}\/[\w.-]{1,16}$/.test(floor) ? floor : null, still: still === true };
}

/** A phone's message, checked; null when it is none. */
export function readSay(text: unknown): Say | null {
  if (typeof text !== "string" || text.length > 1000) return null;
  let m: Record<string, unknown> | null;
  try {
    m = JSON.parse(text);
  } catch {
    return null;
  }
  switch (m?.t) {
    case "in": {
      const pos = readAt(m.pos);
      return (pos !== undefined || m.pos === undefined) && typeof m.key === "string" && SECRET.test(m.key) ? { t: "in", key: m.key, name: cleanName(m.name), pos } : null;
    }
    case "at": {
      const pos = readAt(m.pos);
      return pos === undefined ? null : { t: "at", pos };
    }
    case "out": return typeof m.key === "string" && SECRET.test(m.key) ? { t: "out", key: m.key } : null;
    case "kind": {
      const kind = kindOf(m.kind);
      return kind && { t: "kind", kind };
    }
    case "pick": return typeof m.pick === "string" && m.pick && m.pick.length <= LONG && Number.isInteger(m.rev) ? { t: "pick", pick: m.pick, rev: m.rev as number, hand: m.hand === true } : null;
    default: return null;
  }
}
