// One of the course card's requirements (prerequisites, antirequisites, notes): a row per clause, how much it asks in bold, then its
// courses, each a chip that opens that course's card. Several that are all needed are numbered, to tick off.
import { HStack } from "@astryxdesign/core/HStack";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";
import { VStack } from "@astryxdesign/core/VStack";
import { size } from "../ui/Header";
import type { CourseIndex, CourseRef } from "./courses";
import { clauses, mentions, need, setOut, type Bit } from "./requisites";

/** Notes read as prose; the rest split into clauses. */
const PROSE = new Set(["Notes", "Also known as"]);
const AMOUNT = /(\d+(?: additional)?[ -]units?\b)/;

/** hasLabel: false where the fold it is in already has its name. */
export function Requirement({ label, hasLabel = true, text, self, ix, onOpen }: { label: string; hasLabel?: boolean; text: string; self: string; ix: CourseIndex | null; onOpen: (c: CourseRef) => void }) {
  const rows = !ix ? [{ bits: [text] as Bit[] }] : PROSE.has(label) ? [{ bits: mentions(text, ix) }] : clauses(text, self, ix);
  const code = (c: CourseRef | Exclude<Bit, string>) => `${c.subject} ${c.number}`;
  const titleOf = (c: Exclude<Bit, string>) => ix?.subjects[c.subject]?.find(([n]) => n === c.number)?.[1];
  const chip = (c: Exclude<Bit, string>, i: number) => {
    const title = titleOf(c);
    // a course the calendar no longer lists has no card: say so, so every chip opens one
    return code(c) === self ? <Text key={i}>{self}</Text> : title === undefined ? <Text key={i} color="secondary">{code(c)} (no longer offered)</Text>
      : <Token key={i} size={size === "lg" ? "lg" : "sm"} label={code(c)} description={title} onClick={() => onOpen({ ...c, title })} />;
  };
  const list = (all: Exclude<Bit, string>[], key: number) => {
    const gone = all.filter((c) => code(c) !== self && titleOf(c) === undefined), here = all.filter((c) => !gone.includes(c));
    return (
      <VStack key={key} gap={1}>
        {here.length > 0 && <HStack gap={size === "lg" ? 2 : 1} wrap="wrap">{here.map(chip)}</HStack>}
        {gone.length > 0 && <Text type="supporting">No longer offered: {gone.map(code).join(", ")}</Text>}
      </VStack>
    );
  };
  const words = (bits: Bit[], key: number) => (
    <Text key={key}>
      {/* a list's commas between chips read as noise; the chips' spacing separates them */}
      {bits.map((b, j) => (typeof b !== "string" ? chip(b, j) : (j && typeof bits[j + 1] === "object" ? b.replace(/^\s*,/, "") : b).split(AMOUNT)
        .map((s, k) => (k % 2 ? <Text key={`${j} ${k}`} weight="semibold">{s}</Text> : s))))}
    </Text>
  );
  // an antirequisite's rows are a list and what is said beside it, not things to do
  const all = /^Anti/.test(label) ? undefined : need(rows);
  return (
    <VStack gap={2}>
      {hasLabel && <Text weight="semibold">{label}{all && <Text color="secondary">{all === "all" ? ` · all ${rows.length} needed` : " · any one"}</Text>}</Text>}
      {rows.map((r, i) => (
        <HStack key={i} gap={2} vAlign="start">
          {all === "all" && <Text color="secondary" hasTabularNumbers>{i + 1}</Text>}
          <StackItem size="fill">
            <VStack gap={1}>{setOut(r.bits, all === "all" ? undefined : r.join).map((p, j) => (Array.isArray(p) ? words(p, j) : list(p.list, j)))}</VStack>
          </StackItem>
        </HStack>
      ))}
    </VStack>
  );
}
