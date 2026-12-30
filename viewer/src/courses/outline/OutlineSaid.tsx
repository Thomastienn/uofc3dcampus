// What one outline says, in the order a student asks: what the grade is made of and when, the rules for grading, the letters, the
// textbooks, then the rules for exams and the fees. Printed words are quoted (Quote.tsx); what it does not say has no line, but for
// textbooks: none needed and not said are two answers.
import { HStack } from "@astryxdesign/core/HStack";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { CalendarClock } from "lucide-react";
import { Fragment, type CSSProperties, type ReactNode } from "react";
import "../../findings/figures/figures.css";
import { fixed, PLACES, unsure, whenSay, type Part, type Said } from "./grading";
import { Quote } from "./Quote";

/** A heading over what it is about. */
export const Block = ({ title, children }: { title: string; children: ReactNode }) => (
  <VStack gap={1} hAlign="stretch"><Text type="label" color="secondary">{title}</Text>{children}</VStack>
);

/** When a part is: a test with its day first and in bold; else its day or the printed words. term: undefined when the outline is of another one than the card, so no day of it is one to plan by. */
function Due({ p, term }: { p: Part; term: string | undefined }) {
  const when = whenSay(p, term), where = [p.at && PLACES[p.at], p.how].filter(Boolean).join(", ");
  if (fixed(p) && term) {
    return (
      <HStack gap={2} vAlign="start">
        <CalendarClock size={16} aria-hidden style={{ flex: "none", marginBlockStart: "0.125rem" }} />
        <Text hasTabularNumbers><Text type="inherit" weight="semibold">{when}</Text>{where && `, ${where}`}</Text>
      </HStack>
    );
  }
  const line = [when && (fixed(p) ? when : `Due ${when}`), where].filter(Boolean).join(", ");
  return (
    <>
      {line && <Text type="supporting" color="secondary" hasTabularNumbers>{line.replace(/^./, (c) => c.toUpperCase())}</Text>}
      {p.due && (p.old ? <Text type="supporting" color="secondary">{`“${p.due}” as printed, likely a wrong date`}</Text> : <Quote text={p.due} room={90} quiet />)}
    </>
  );
}

/** A line per part, tinted as far as its share of the whole grade. plus: they come on top of the 100%. */
const Parts = ({ parts, plus, term }: { parts: Part[]; plus?: boolean; term: string | undefined }) => (
  <ul className="figure-bars">
    {parts.map((p, i) => (
      <li key={i} style={{ "--share": p.weight / 100 } as CSSProperties}>
        <HStack className="figure-bar" gap={3} hAlign="between">
          <StackItem size="fill"><Text>{p.name}</Text></StackItem>
          <Text weight="semibold" hasTabularNumbers textWrap="nowrap">{`${plus ? "+" : ""}${p.weight}%`}</Text>
        </HStack>
        {(p.date || p.due || p.at || p.how || p.note) && <VStack gap={0.5} hAlign="start"><Due p={p} term={term} />{p.note && <Quote text={p.note} room={90} quiet />}</VStack>}
      </li>
    ))}
  </ul>
);

/** term: the card's, undefined when the outline is of another. */
export function OutlineSaid({ said: s, term }: { said: Said; term: string | undefined }) {
  return (
    <>
      <Block title="What the grade is made of">
        <Parts parts={s.parts} term={term} />
        {unsure(s) && <Text type="supporting">The outline's rules speak of a final exam, but its list of weights has none. Ask the instructor.</Text>}
      </Block>
      {s.bonus && <Block title="Bonus, on top of the 100%"><Parts parts={s.bonus} plus term={term} /></Block>}
      {s.pass && <Block title="Grading rules"><Quote text={s.pass} /></Block>}
      {s.outside && (
        <Block title="Also outside class hours">
          {s.outside.map((x, i) => <Text key={i} hasTabularNumbers>{x.what}<Text color="secondary">{`, ${x.say ? `“${x.say}” as printed, likely a wrong date` : whenSay(x, term)}`}</Text></Text>)}
        </Block>
      )}
      {s.cutoffs && (
        <Block title="Least percent for each letter">
          <dl className="outline-letters">{Object.entries(s.cutoffs).map(([l, n]) => <div key={l}><dt>{l}</dt><dd>{n}</dd></div>)}</dl>
        </Block>
      )}
      <Block title="Textbooks">
        {!s.textbooks ? <Text color="secondary">None listed. The outline may still name one in its text.</Text> : !s.textbooks.length ? <Text>None needed.</Text>
          : s.textbooks.map((b, i) => <Fragment key={i}><Text type="supporting" weight="semibold">{b.need.replace(/^./, (c) => c.toUpperCase())}</Text><Quote text={b.text} room={160} /></Fragment>)}
      </Block>
      {s.exams && <Block title="In tests and exams"><Quote text={s.exams} /></Block>}
      {s.fees && <Block title="Extra fees"><Quote text={s.fees} /></Block>}
    </>
  );
}
