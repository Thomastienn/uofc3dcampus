// One of the course card's requirements (prerequisites, antirequisites, notes): its clauses one per row, each course a
// chip that opens that course's card.
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";
import { VStack } from "@astryxdesign/core/VStack";
import type { CourseIndex, CourseRef } from "./courses";
import { clauses, mentions, type Bit } from "./requisites";

/** Notes read as prose; the rest split into clauses. */
const PROSE = new Set(["Notes", "Also known as"]);

export function Requirement({ label, text, self, ix, onOpen }: { label: string; text: string; self: string; ix: CourseIndex | null; onOpen: (c: CourseRef) => void }) {
  const rows = !ix ? [{ bits: [text] as Bit[] }] : PROSE.has(label) ? [{ bits: mentions(text, ix) }] : clauses(text, self, ix);
  const chip = (b: Exclude<Bit, string>, i: number) => {
    const code = `${b.subject} ${b.number}`, title = ix?.subjects[b.subject]?.find(([n]) => n === b.number)?.[1];
    // a course the catalog no longer lists (or this one) stays text, so every chip opens a card
    return title === undefined || code === self ? code
      : <Token key={i} size="sm" label={code} description={title} onClick={() => onOpen({ subject: b.subject, number: b.number, title })} />;
  };
  return (
    <VStack gap={1}>
      <Text type="label" color="secondary">{label}</Text>
      {rows.map((r, i) => (
        <Text key={i}>
          {r.join && <Text color="secondary">{r.join} </Text>}
          {/* a list's commas between chips read as noise; the chips' spacing separates them */}
          {r.bits.map((b, j) => (typeof b !== "string" ? chip(b, j) : j && typeof r.bits[j + 1] === "object" ? b.replace(/^\s*,/, "") : b))}
        </Text>
      ))}
    </VStack>
  );
}
