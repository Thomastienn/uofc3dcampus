// The one line under a card's closed section that says what is in it, made only from what the section holds; undefined where
// that has nothing to say. Pure (no DOM, no store).

const lower = (s: string) => (/^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s); // not "TV carts"
const upper = (s: string) => s.replace(/^./, (c) => c.toUpperCase());
const line = (parts: string[]) => (parts.length ? upper(parts.join(", ")) : undefined);

/** "Nickle Galleries, 5 more"; a name's own detail (", main office") is left to the list. */
export const firstOf = (names: string[] = []) =>
  names.length ? `${names[0].split(",")[0]}${names.length > 1 ? `, ${names.length - 1} more` : ""}` : undefined;

/** Whether the front and the back of a room are reached by wheelchair, as its rows put it; null for a word that is neither. */
const reached = (v?: string) => (!v ? undefined : /^(yes|access in room)$/i.test(v) ? true : /^no\b/i.test(v) ? false : null);
function wheelchair(rows: [string, string][]): string[] {
  const at = (l: string) => reached(rows.find(([label]) => label === l)?.[1]), front = at("Wheelchair access, front"), back = at("Wheelchair access, back");
  if (front && back) return ["wheelchair access"];
  if (front || back) return [`wheelchair access, ${front ? "front" : "back"}${(front ? back : front) === false ? " only" : ""}`];
  return front === false && back === false ? ["no wheelchair access"] : [];
}

/** What a classroom has, from one group of its rows (roomFacts.ts classroomRows): "1 projector, 2 projector screens, speakers". What it has not is left to the rows. */
export function roomHint(rows: [label: string, value: string][]): string | undefined {
  return line([...wheelchair(rows), ...rows.flatMap(([label, v]) =>
    v === "Yes" ? (label.startsWith("Wheelchair access") ? [] : [lower(label)])
      : /^[1-9]\d*$/.test(v) ? [`${v} ${lower(v === "1" ? label.replace(/s$/, "") : label)}`]
      : label === "Chair type" && /^(fixed|move?able)$/i.test(v) ? [`${v.toLowerCase()} chairs`] : [])]);
}
