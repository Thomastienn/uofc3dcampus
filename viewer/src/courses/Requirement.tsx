// One of the course card's requirements (prerequisites, antirequisites, notes): its clauses one per row, each course a
// chip that opens that course's card.
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";
import { VStack } from "@astryxdesign/core/VStack";
import type { CourseIndex, CourseRef } from "./courses";
import { clauses, mentions, need, type Bit } from "./requisites";

/** Notes read as prose; the rest split into clauses. */
const PROSE = new Set(["Notes", "Also known as"]);

export function Requirement({ label, text, self, ix, onOpen }: { label: string; text: string; self: string; ix: CourseIndex | null; onOpen: (c: CourseRef) => void }) {
  const rows = !ix ? [{ bits: [text] as Bit[] }] : PROSE.has(label) ? [{ bits: mentions(text, ix) }] : clauses(text, self, ix);
  const chip = (b: Exclude<Bit, string>, i: number) => {
    const code = `${b.subject} ${b.number}`, title = ix?.subjects[b.subject]?.find(([n]) => n === b.number)?.[1];
    // a course the calendar no longer lists has no card: say so, so every chip opens one
    return code === self ? code : title === undefined ? <Text key={i}>{code}<Text color="secondary"> (no longer offered)</Text></Text>
      : <Token key={i} size="sm" label={code} description={title} onClick={() => onOpen({ subject: b.subject, number: b.number, title })} />;
  };
  const all = need(rows);
  return (
    <VStack gap={1}>
      <Text type="label" color="secondary">{label}{all === "all" ? ` · all ${rows.length} needed` : all === "one" ? " · any one" : ""}</Text>
      {rows.map((r, i) => (
        <Text key={i}>
          {/* numbered when all are needed, so a row reads as one item to tick off; "or" inside a row is the choice */}
          {all === "all" ? <Text color="secondary" hasTabularNumbers>{i + 1}.  </Text> : r.join && (all !== "one" || i) && <Text color="secondary">{r.join} </Text>}
          {/* a list's commas between chips read as noise; the chips' spacing separates them */}
          {r.bits.map((b, j) => (typeof b !== "string" ? chip(b, j) : j && typeof r.bits[j + 1] === "object" ? b.replace(/^\s*,/, "") : b))}
        </Text>
      ))}
    </VStack>
  );
}
