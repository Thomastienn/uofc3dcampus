// A term's sections on a course's card: a list per kind of class with the building it is probably in, and a row per section
// that is read by shape: its days as marks, its times, a coloured word for its seats, who teaches it.
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { VStack } from "@astryxdesign/core/VStack";
import { MapPin } from "lucide-react";
import { Fragment, useState } from "react";
import type { Office } from "../findings/found";
import { OfficeLine } from "../findings/OfficeLine";
import { size } from "../ui/Header";
import { ui, type RoomRef } from "../ui/store";
import { aside, instructors, MAIN, rateUrl, weekdays, when, type Meeting, type Section } from "./courses";
import { seatLines } from "./seats";
import { guessOf, LIKELY, named, odds, type Guess, type Where } from "./where";

/** The class search's status words, as short coloured ones. */
const STATUS: Record<string, [word: string, color: "green" | "yellow" | "red"]> = { Open: ["Open", "green"], "Wait List": ["Wait list", "yellow"], Closed: ["Closed", "red"] };
export const KINDS: Record<string, string> = { LEC: "Lectures", LAB: "Labs", TUT: "Tutorials", SEM: "Seminars" };
/** Sections shown of a kind before "Show all": a big course has 50 labs. */
const FEW = 3;

/** The kinds of class among the sections whose building is guessed. */
export const guessed = (where: Where | null, sections: Section[]) => [...new Map(sections.filter((s) => s.location === MAIN).map((s) => [s.component, s])).values()].flatMap((s) => {
  const g = KINDS[s.component] && guessOf(where, s);
  return g ? [{ k: s.component, g }] : [];
});

const WEEK = ["Mo", "Tu", "We", "Th", "Fr"];
/** The week's letters, those with a class filled. A weekend day shows only where there is a class on it. */
function Days({ days }: { days: string }) {
  const on = days.match(/../g)!;
  return (
    <HStack gap={0.5}>
      <VisuallyHidden>{weekdays(days)}</VisuallyHidden>
      {[...WEEK, ...["Sa", "Su"].filter((d) => on.includes(d))].map((d) => (
        <span key={d} aria-hidden style={{
          display: "grid", placeItems: "center", width: "1.375rem", height: "1.375rem", borderRadius: "var(--radius-full)", fontSize: "var(--font-size-xs)",
          ...(on.includes(d) ? { background: "var(--color-background-blue)", color: "var(--color-text-blue)", fontWeight: "var(--font-weight-semibold)" } : { color: "var(--color-text-secondary)" }),
        }}>{WEEK.includes(d) ? d[0] : d}</span>
      ))}
    </HStack>
  );
}

const Meets = ({ m }: { m: Meeting }) => (m.days && m.start ? (
  <HStack gap={2} vAlign="center" wrap="wrap"><Days days={m.days} /><Text weight="semibold" hasTabularNumbers>{`${m.start}–${m.end}`}</Text></HStack>
) : <Text>{when(m)}</Text>);

/** The building a kind of class is likeliest in, its code first as the map's tags have it; the next likeliest are in Sources. */
function Place({ g: { at: [best] } }: { g: Guess }) {
  return (
    <HStack gap={1} vAlign="center">
      <MapPin size={16} aria-hidden className="ui-fact-icon" />
      <StackItem size="fill">
        <Text maxLines={1}>{`${best.pct >= LIKELY ? "Probably" : "Maybe"} in ${best.in.join(" or ")}`}<Text color="secondary">{` · ${named(best, ui.get().buildings)}`}</Text></Text>
      </StackItem>
      <StackItem size="static"><Token size="sm" label={`Guess, ${odds(best)} likely`} /></StackItem>
    </HStack>
  );
}

interface Props { where: Where | null; cleared: string | undefined; today: string; offices: Record<string, Office> | undefined; onRoom: (r: RoomRef) => void }

function Row({ s, cleared, today, offices, onRoom }: Props & { s: Section }) {
  const status = s.seats?.status ?? s.status, [word, color] = STATUS[status ?? ""] ?? [status, "gray" as const], who = instructors(s);
  const lines = [aside(s), ...(s.seats ? seatLines(s.seats, cleared, today) : [])].filter(Boolean);
  return (
    <ListItem align="first-line" label={<VStack gap={1}>{[...new Map(s.meetings.map((m) => [when(m), m]))].map(([k, m]) => <Meets key={k} m={m} />)}</VStack>}
      description={lines.length || who.length ? (
        <VStack>
          {who.length > 0 && <Text color="secondary">{who.map((n, i) => <Fragment key={n}>{i > 0 && ", "}<Link href={rateUrl(n)} isExternalLink>{n}</Link></Fragment>)}</Text>}
          {who.map((n) => offices?.[n] && <OfficeLine key={n} office={offices[n]} who={who.length > 1 ? n : undefined} onRoom={onRoom} />)}
          {lines.map((l, i) => <Text key={i} color="secondary" hasTabularNumbers>{l}</Text>)}
        </VStack>) : undefined}
      startContent={<Text color="secondary" hasTabularNumbers>{s.section}</Text>}
      endContent={word && <Token size="sm" color={color} label={word} />} />
  );
}

/** One kind's sections. open: where a phone's sheet opens to. */
function Kind({ k, list, open, ...rest }: Props & { k: string; list: Section[]; open: boolean }) {
  const [all, setAll] = useState(false), guess = guessed(rest.where, list)[0]?.g;
  const shown = all || list.length <= FEW + 1 ? list : list.slice(0, FEW);
  return (
    <VStack gap={1} hAlign="stretch" data-peek={open ? "open" : undefined}>
      <List density="compact" edge="flush" header={
        <VStack gap={1}>
          <Text weight="semibold">{KINDS[k] ?? k}</Text>
          {guess ? <Place g={guess} /> : list.some((s) => s.location === MAIN) && <Text type="supporting">The university does not publish where these meet.</Text>}
        </VStack>}>
        {shown.map((s) => <Row key={s.section} s={s} {...rest} />)}
      </List>
      {shown.length < list.length && <Button size={size} variant="ghost" label={`Show all ${list.length} ${(KINDS[k] ?? "sections").toLowerCase()}`} onClick={() => setAll(true)} />}
    </VStack>
  );
}

/** A list per kind (lectures, tutorials...) in the order the class search gives them. */
export const Sections = ({ sections, ...rest }: Props & { sections: Section[] }) => [...new Set(sections.map((s) => s.component))].map((k, i) => (
  <Kind key={k} k={k} list={sections.filter((s) => s.component === k)} open={!i} {...rest} />
));
