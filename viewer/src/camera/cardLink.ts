// Links that open a card or a list of the panel, beside those to a place on the map (link.ts). Pure: the Worker reads them too, for what a chat shows (pages/share.ts).
//   ?course=CPSC 331            ?degree=<program code>&plan=<plan's name>     ?award=<id>
//   ?event=<title>&at=<start, ms>&by=<host>     ?person=<their page in the directory, without https://> (staff/staff.ts personId)
//   ?list=clubs&q=chess&kind=   a list, what it is searched for and the kind picked in it; of awards its filters, of busy the half hour

export const LISTS = ["awards", "book", "busy", "clubs", "courses", "dates", "events", "notes", "notices", "programs", "staff", "work"] as const;
export type ListName = (typeof LISTS)[number];

/** id: what the card is of, as its file names it. plan: left out for a program's first. by: two clubs hold a "Bake Sale" at the same hour. */
export type CardLink =
  | { card: "course" | "award" | "person"; id: string }
  | { card: "degree"; id: string; plan?: string }
  | { card: "event"; id: string; at: number; by?: string }
  | { card: "list"; id: ListName; q?: string; kind?: string };

const CARDS = ["course", "degree", "award", "event", "person", "list"] as const satisfies CardLink["card"][];
/** Every parameter of these links: a page where the card has been closed drops them (offline/take.ts). */
export const CARD_KEYS = [...CARDS, "plan", "at", "by", "q", "kind"];

/** The query that opens l. */
export function cardQuery({ card, id, ...more }: CardLink): string {
  const q = new URLSearchParams({ [card]: id });
  for (const [k, v] of Object.entries(more)) if (v !== undefined && v !== "") q.set(k, String(v));
  return `?${q}`;
}

/** The card or list a link opens; null for none, or one that is not whole. */
export function readCard(search: string): CardLink | null {
  const q = new URLSearchParams(search), card = CARDS.find((c) => q.get(c)?.trim());
  if (!card) return null;
  const id = q.get(card)!.trim(), get = (k: string) => q.get(k)?.trim() || undefined;
  if (card === "event") return get("at") && Number.isFinite(+get("at")!) ? { card, id, at: +get("at")!, ...(get("by") && { by: get("by") }) } : null;
  if (card === "degree") return { card, id, ...(get("plan") && { plan: get("plan") }) };
  if (card !== "list") return { card, id };
  const list = LISTS.find((l) => l === id.toLowerCase());
  return list ? { card, id: list, ...(get("q") && { q: get("q") }), ...(get("kind") && { kind: get("kind") }) } : null;
}
