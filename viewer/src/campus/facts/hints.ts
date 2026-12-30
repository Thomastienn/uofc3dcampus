// The short answer at the end of a card's closed section (Fold), made only from what the section holds; undefined where that
// has nothing to say, or nothing that fits beside the section's title. Pure (no DOM, no store).

import { lower, point } from "./roomFacts.ts";

const upper = (s: string) => s.replace(/^./, (c) => c.toUpperCase());
/** Letters a section's title and its hint have together, on one line of a 390 px phone. */
const LINE = 38;
export const fits = (title: string, hint: string) => title.length + hint.length <= LINE;

/** As many of the parts, the most useful first, as fit, with how many more there are where that fits too: "1 projector, 5 more". */
export function fit(title: string, parts: string[]): string | undefined {
  for (let n = parts.length; n; n--) {
    const some = upper(parts.slice(0, n).join(", ")), say = [...(n < parts.length ? [`${some}, ${parts.length - n} more`] : []), some].find((s) => fits(title, s));
    if (say) return say;
  }
}

/** "Nickle Galleries, 5 more"; a name's own detail (", main office") is left to the list. The first that fits, without "Department of" if that is what it takes. */
export function firstOf(title: string, names: string[] = []): string | undefined {
  const more = names.length > 1 ? `, ${names.length - 1} more` : "";
  return names.map((n) => n.split(",")[0]).flatMap((n) => [n, n.replace(/^(Department|Faculty) of /, "")]).map((n) => n + more).find((n) => fits(title, n));
}

/** Whether a wheelchair reaches the front and the back of a room, in as few words as say it. */
function wheelchair(rows: [string, string][]): string[] {
  const at = (l: string) => { const row = rows.find(([label]) => label === l); return row && point(row).has; };
  const front = at("Wheelchair access, front"), back = at("Wheelchair access, back");
  if (front && back) return ["wheelchair access"];
  if (front || back) return [`wheelchair, ${front ? "front" : "back"}${(front ? back : front) === false ? " only" : ""}`];
  return front === false && back === false ? ["no wheelchair access"] : [];
}

/** What a classroom has, from some of its rows (roomFacts.ts classroomRows): "1 projector, 2 screens". What it has not is left to the rows. */
export function roomHint(title: string, rows: [label: string, value: string][]): string | undefined {
  return fit(title, [...wheelchair(rows), ...rows.flatMap((row) => {
    const [label, v] = row;
    if (label === "Chair type" && /^(fixed|move?able)$/i.test(v)) return [`${v.toLowerCase()} chairs`];
    return point(row).has && !label.startsWith("Wheelchair access") ? [lower(point(row).say).replace("projector screen", "screen").replace("elevator access", "elevator")] : [];
  })]);
}

/** The ways to pay that a car park's payment sentences name; one that says what is not taken names none. */
export const payHint = (title: string, says: string[]) =>
  fit(title, says.filter((s) => !/\b(no|not)\b/i.test(s)).flatMap((s) => s.match(/Visa|Mastercard|American Express|coins|parking app/g) ?? []));
