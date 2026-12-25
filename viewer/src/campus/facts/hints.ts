// The one line under a card's closed section that says what is in it, made only from what the section holds; undefined where
// that has nothing to say. Pure (no DOM, no store).

import { lower, point } from "./roomFacts.ts";

const upper = (s: string) => s.replace(/^./, (c) => c.toUpperCase());
/** Letters a hint has room for on a 390 px phone, at the size Fold draws it. */
const ROOM = 48;

/** As many of the parts, the most useful first, as show whole on a phone, then how many more there are: "1 projector, 2 screens, 5 more". */
export function fit(parts: string[]): string | undefined {
  const say = (n: number) => upper([...parts.slice(0, n), ...(n < parts.length ? [`${parts.length - n} more`] : [])].join(", "));
  let n = parts.length;
  while (n > 1 && say(n).length > ROOM) n--;
  return n ? say(n) : undefined;
}

/** "Nickle Galleries, 5 more"; a name's own detail (", main office") is left to the list. The first that shows whole, without "Department of" if that is what it takes. */
export function firstOf(names: string[] = []): string | undefined {
  const more = names.length > 1 ? `, ${names.length - 1} more` : "";
  return names.map((n) => n.split(",")[0]).flatMap((n) => [n, n.replace(/^(Department|Faculty) of /, "")]).map((n) => n + more).find((n) => n.length <= ROOM);
}

/** Whether a wheelchair reaches the front and the back of a room, in as few words as say it. */
function wheelchair(rows: [string, string][]): string[] {
  const at = (l: string) => { const row = rows.find(([label]) => label === l); return row && point(row).has; };
  const front = at("Wheelchair access, front"), back = at("Wheelchair access, back");
  if (front && back) return ["wheelchair access"];
  if (front || back) return [`wheelchair access (${front ? "front" : "back"}${(front ? back : front) === false ? " only" : ""})`];
  return front === false && back === false ? ["no wheelchair access"] : [];
}

/** What a classroom has, from one group of its rows (roomFacts.ts classroomRows): "1 projector, 2 screens, speakers". What it has not is left to the rows. */
export function roomHint(rows: [label: string, value: string][]): string | undefined {
  return fit([...wheelchair(rows), ...rows.flatMap((row) => {
    const [label, v] = row;
    if (label === "Chair type" && /^(fixed|move?able)$/i.test(v)) return [`${v.toLowerCase()} chairs`];
    return point(row).has && !label.startsWith("Wheelchair access") ? [lower(point(row).say).replace("projector screen", "screen").replace("elevator access", "elevator")] : [];
  })]);
}

/** The ways to pay that a car park's payment sentences name; one that says what is not taken names none. */
export const payHint = (says: string[]) => fit(says.filter((s) => !/\b(no|not)\b/i.test(s)).flatMap((s) => s.match(/Visa|Mastercard|American Express|coins|parking app/g) ?? []));
