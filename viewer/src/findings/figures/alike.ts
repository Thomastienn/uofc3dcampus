// Findings of one kind said once: what several share (mark, date, a sentence of their notes) goes on their heading, figures whose
// names and values follow one pattern become a table or bars, and so does a list inside one value. It reads only the shape of the
// words, never which finding it is; what fits no pattern stays a figure on its own. Pure.
import type { Finding } from "../../../../schema/findings.ts";
import { markOf, said } from "../found.ts";

/** What a figure, or a heading over several, has to say besides the value. notes: sentence by sentence. */
export interface Aside { mark: "Guess" | "Signal" | null; asOf?: string; notes: string[] }
export interface Figure extends Aside { f: Finding; name: string }
/** One part of a value: "Mon 209", "34 rooms", "106 of 273". n: null where it is not known. of: what it is out of, where it says. */
export interface Cell { col: string; say: string; n: number | null; of?: number; /** the name came first, "Mon 209": such columns count the same thing */ named?: boolean }
/** Figures under one heading. title and cells, one list per figure: those a pattern fits, else they share only the aside. */
export interface Run extends Aside { title?: string; cells?: Cell[][]; figures: Figure[] }
export interface Row { name: string; say: string; /** what comes after it, "37 awards" */ more?: string; /** 0 to 1, where a bar says something. */ share?: number }

/** Between two sentences, and not inside a quote. */
const SENTENCE = /(?<=[.!?])\s+(?=[A-Z0-9](?:[^"]*"[^"]*")*[^"]*$)/;
const figure = (f: Finding): Figure => ({
  f, name: f.label, mark: markOf(f), asOf: f.asOf === f.value ? undefined : f.asOf, notes: f.note?.split(SENTENCE) ?? [],
});

/** What all of them say, and them without it. */
function share(figs: Figure[]): Aside & { figures: Figure[] } {
  const [a] = figs, every = (same: (x: Figure) => boolean) => figs.length > 1 && figs.every(same);
  const mark = every((x) => x.mark === a.mark) ? a.mark : null, asOf = every((x) => x.asOf === a.asOf) ? a.asOf : undefined;
  const notes = figs.length > 1 ? a.notes.filter((n) => figs.every((x) => x.notes.includes(n))) : [];
  return { mark, asOf, notes, figures: figs.map((x) => ({ ...x, mark: mark ? null : x.mark, asOf: asOf ? undefined : x.asOf, notes: x.notes.filter((n) => !notes.includes(n)) })) };
}

const NUM = String.raw`\$?\d[\d,]*(?:\.\d+)?%?`, SCALE: Record<string, number> = { thousand: 1e3, million: 1e6, billion: 1e9 };
const OF = new RegExp(`^(${NUM}) of (${NUM})$`), NAMED = new RegExp(`^(\\D+) (${NUM})$`), COUNT = new RegExp(`^(${NUM})(?: (\\D+))?$`);
const num = (s: string) => Number(s.replace(/[$,%]/g, ""));
const one = (unit = "") => unit.replace(/s$/, ""); // "1 permit" goes with "10 permits"

function cellsOf(f: Finding): Cell[] | null {
  if (f.value === null || f.mark === "unknown") return null;
  if (typeof f.value === "number") return [{ col: f.unit ?? "", say: said(f), n: f.value }];
  const cells = f.value.split(", ").map((s): Cell | null => {
    const of = OF.exec(s), named = NAMED.exec(s), count = COUNT.exec(s), none = / not known$/.test(s);
    return of ? { col: "", say: s, n: num(of[1]), of: num(of[2]) } : named ? { col: named[1], say: named[2], n: num(named[2]), named: true }
      : count ? { col: count[2] ?? "", say: count[1], n: num(count[1]) } : none ? { col: s.replace(/ not known$/, ""), say: "Not known", n: null } : null;
  });
  if (cells.some((c) => !c)) return null;
  return cells.length === 1 ? [{ ...cells[0]!, say: f.value }] : (cells as Cell[]);
}

const upper = (s: string) => s[0].toUpperCase() + s.slice(1);
/** A name for all of them and one for each: the first words they share and the rest, or one name and their dates. Null where there is no such pair. */
function naming(figs: Figure[]): { title: string; names: string[] } | null {
  const ws = figs.map((x) => x.name.split(" ")), dates = figs.map((x) => x.asOf);
  if (figs.every((x) => x.name === figs[0].name)) return dates.every((d, i) => d && dates.indexOf(d) === i) ? { title: figs[0].name, names: dates as string[] } : null;
  let n = 0;
  while (ws.every((w) => w[n] === ws[0][n])) n++;
  if (n < 2 || ws.some((w) => w.length === n)) return null;
  return { title: ws[0].slice(0, n).join(" ").replace(/ (at|by|for|in|of|on|to)$/, ""), names: ws.map((w) => upper(w.slice(n).join(" "))) };
}

/** The figures of a part, under what they all share. Those of one pattern that follow one another are a table; three or more that share a sentence are together. */
export function alike(findings: Finding[]): Aside & { blocks: (Figure | Run)[] } {
  const { figures: figs, ...aside } = share(findings.map(figure)), cells = figs.map((x) => cellsOf(x.f)), blocks: (Figure | Run)[] = [];
  /** How far from i they go on being of one kind. */
  const until = (i: number, same: (group: Figure[], j: number) => boolean) => {
    let j = i + 1;
    while (j < figs.length && same(figs.slice(i, j + 1), j)) j++;
    return j;
  };
  const cols = (i: number) => cells[i]?.map((c) => one(c.col)).join("|");
  const tableTo = (i: number) => until(i, (group, j) => cols(j) !== undefined && cols(j) === cols(i) && figs[j].mark === figs[i].mark && naming(group) !== null); // a row has no place for a tag of its own
  for (let i = 0; i < figs.length;) {
    const table = tableTo(i), note = until(i, (group, j) => share(group).notes.length > 0 && tableTo(j) - j < 3);
    if (table - i > 2) {
      const group = figs.slice(i, table), { title, names } = naming(group)!, run = share(group);
      blocks.push({ ...run, title, cells: cells.slice(i, table) as Cell[][], figures: run.figures.map((x, k) => ({ ...x, name: names[k], asOf: x.asOf === names[k] ? undefined : x.asOf })) });
      i = table;
    } else if (note - i > 2) {
      blocks.push(share(figs.slice(i, note)));
      i = note;
    } else blocks.push(figs[i++]);
  }
  return { ...aside, blocks };
}

const YEAR = /^(1[89]|20)\d\d$/;
/** How far each bar goes: of its whole where it says one, else of the longest. None for years, where all are the same, or where one is below 0. */
export function shares(cells: Cell[]): (number | undefined)[] {
  const known = cells.filter((c) => c.n !== null), ns = known.map((c) => c.n!), top = Math.max(...ns);
  const bar = Math.min(...ns) >= 0 && known.every((c) => !YEAR.test(c.say)) && (known.some((c) => c.of || c.say.endsWith("%")) || Math.min(...ns) < top);
  return cells.map((c) => (bar && c.n !== null ? c.n / (c.of ?? (c.say.endsWith("%") ? 100 : top)) : undefined));
}

/** How strong each cell of a table is tinted, 0 to 1 from the lowest to the highest: of the whole table where its columns count the same thing, else of its column. */
export function tints(cells: Cell[][]): number[][] {
  const same = cells[0].every((c) => c.named);
  return cells.map((row) => row.map((c, k) => {
    const ns = (same ? cells.flat() : cells.map((r) => r[k])).flatMap((x) => x.n ?? []), low = Math.min(...ns), high = Math.max(...ns);
    return c.n === null ? 0 : (c.n - low) / (high - low || 1);
  }));
}

const AMOUNT = new RegExp(`^(.*\\D) (${NUM})( thousand| million| billion)?( min)?((?:, ${NUM} [a-z]+)*)$`), REMARK = /^(.+) \(([^()]+)\)$/, SAID = /^([^:]+): (.{1,34})$/;
/** Rows a card shows of one value; a longer list reads better as text. */
const MOST = 15;
/** The rows of a value that is a list: "corridors 25%, washrooms 2%", "Tier 1: 22; Tier 2: 60", "honey bee (23)"; null for any other. Bars only for plain amounts, as what is in brackets may be a room: a bare number keeps them. */
export function listOf(f: Finding): Row[] | null {
  if (typeof f.value !== "string") return null;
  const items = f.value.split(f.value.includes("; ") ? "; " : ", ");
  if (items.length < 2 || items.length > MOST) return null;
  const all = (re: RegExp) => { const ms = items.map((s) => re.exec(s)); return ms.every((m) => m) ? (ms as RegExpExecArray[]) : null; };
  const amounts = all(AMOUNT);
  // of one kind: all dollars, all shares or all counts; dates are said as they are
  if (amounts && new Set(amounts.map((m) => m[2].replace(/[\d.,]/g, ""))).size === 1 && !amounts.every((m) => YEAR.test(m[2]))) {
    const bars = shares(amounts.map((m) => ({ col: "", say: m[2], n: num(m[2]) * (SCALE[m[3]?.trim()] ?? 1) })));
    return amounts.map((m, i) => ({ name: upper(m[1].replace(/:$/, "")), say: m.slice(2, 5).join(""), more: m[5].slice(2) || undefined, share: bars[i] }));
  }
  return (all(REMARK) ?? all(SAID))?.map((m) => ({ name: upper(m[1]), say: m[0].endsWith(`(${m[2]})`) && /^\d+[A-Z]?$/.test(m[2]) ? `(${m[2]})` : m[2] })) ?? null;
}
