// The link of a meeting: ?meet=coffee&from=MS&from=TFDL&from=ENG 201, the kind of place and where each one starts. Pure, so it can be tested.
import { isSpot, spotName, type BuildingRef, type Hit } from "../../ui/store.ts";

/** What can be met at: its id in a link, and the kinds of place it is (search.ts ofKind). A topic of the same id (ui/search/topics.ts
 *  pins) finds the same places, but Any seat, which is study spots and benches. one: "No café is open…". */
export const KINDS = [
  { id: "food", label: "Food", one: "food outlet", kinds: ["food", "cafe"] },
  { id: "coffee", label: "Coffee", one: "café", kinds: ["cafe"] },
  { id: "study", label: "Study", one: "study spot", kinds: ["study"] },
  { id: "seat", label: "Any seat", one: "seat", kinds: ["study", "bench"] },
] as const;
export type KindId = (typeof KINDS)[number]["id"];
/** People, at least and at most. */
export const MIN_STARTS = 2, MAX_STARTS = 5;

/** A start in the link: a building's code, a room, or a place's name with its spot in whole metres, as six cafés have one name. "" for
 *  the user's own position: a link never carries it (camera/link.ts). */
export function startText(h: Hit | BuildingRef): string {
  if (!isSpot(h)) return h.id;
  if (!("kind" in h)) return spotName(h);
  return h.kind === "here" ? "" : `${h.name} @${Math.round(h.x)},${Math.round(h.z)}`;
}
/** The query that opens this meeting; "" while no start can be shared. */
export function meetQuery(starts: (Hit | BuildingRef)[], kind: KindId): string {
  const from = starts.map(startText).filter(Boolean);
  return from.length ? `?${new URLSearchParams([["meet", kind], ...from.map((f) => ["from", f])])}` : "";
}
/** ?meet and its ?from; null without a meet. A kind not known is food. */
export function readMeet(search: string): { kind: KindId; from: string[] } | null {
  const q = new URLSearchParams(search), k = q.get("meet");
  if (k === null) return null;
  return { kind: KINDS.find((x) => x.id === k)?.id ?? KINDS[0].id, from: q.getAll("from").map((t) => t.trim()).filter(Boolean).slice(0, MAX_STARTS) };
}
/** A link's start as search finds it: the building of that code, the match nearest the spot it names, else the first; undefined when nothing matches. */
export function findStart(text: string, search: (q: string, spotsOnly?: boolean, best?: boolean) => Hit[]): Hit | undefined {
  const at = text.match(/^(.*) @(-?\d+),(-?\d+)$/);
  if (!at) return search(text).find((h) => !isSpot(h) && h.id === text.toUpperCase()) ?? search(text)[0];
  const far = (h: Hit) => (isSpot(h) && "kind" in h ? Math.hypot(h.x - +at[2], h.z - +at[3]) : Infinity);
  // all that match as well as the first: a list cut at 50 may not hold this one of 350 benches
  return search(at[1], true, true).reduce<Hit | undefined>((a, b) => (!a || far(b) < far(a) ? b : a), undefined);
}
