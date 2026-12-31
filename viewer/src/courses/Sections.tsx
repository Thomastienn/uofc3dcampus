// A term's sections on a course's card: a list per kind of class with the building it is probably in, and a row per section
// that is read by shape: its days as marks, its times, its seats (a coloured word where it has none), who teaches it.
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { Token } from "@astryxdesign/core/Token";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { VStack } from "@astryxdesign/core/VStack";
import { MapPin } from "lucide-react";
import { Fragment, useState } from "react";
import { cardQuery } from "../camera/cardLink";
import type { Office } from "../findings/found";
import { OfficeLine } from "../findings/OfficeLine";
import { personId, type Person } from "../staff/staff";
import { Guess as Guessed } from "../ui/card/Guess";
import { size } from "../ui/Header";
import { ui } from "../ui/store";
import { aside, instructors, MAIN, rateUrl, WEEK, weekdays, weekOf, when, type Meeting, type Section } from "./courses";
import { reservedLines, seatsFree, waitLine } from "./seats";
import { guessOf, named, odds, type Guess, type Where } from "./where";

/** The class search's status words that have a colour: a section with a seat is the usual one, and quiet. "Closed" can be full or not taking students, so it does not say full. */
const NOT_OPEN: Record<string, { label: string; color: "yellow" | "red" }> = { "Wait List": { label: "Wait list", color: "yellow" }, Closed: { label: "Closed", color: "red" } };
export const KINDS: Record<string, string> = { LEC: "Lectures", LAB: "Labs", TUT: "Tutorials", SEM: "Seminars" };
/** What a teacher's name opens. */
export const NAMES = "A teacher's name opens their staff directory card where one person fits by name and department, else a search on Rate My Professors.";
/** Sections shown of a kind before "Show all": a big course has 50 labs. */
const FEW = 3;

/** The kinds of class among the sections whose building is guessed. */
export const guessed = (where: Where | null, sections: Section[]) => [...new Map(sections.filter((s) => s.location === MAIN).map((s) => [s.component, s])).values()].flatMap((s) => {
  const g = KINDS[s.component] && guessOf(where, s);
  return g ? [{ k: s.component, g }] : [];
});

/** The week's letters, those with a class filled. week: the days marked, one set for a whole list, so its times line up. */
function Days({ days, week }: { days: string; week: string[] }) {
  const on = days.match(/../g)!;
  return (
    <HStack gap={0.5}>
      <VisuallyHidden>{weekdays(days)}</VisuallyHidden>
      {week.map((d) => (
        <span key={d} aria-hidden style={{
          display: "grid", placeItems: "center", width: "1.375rem", height: "1.375rem", borderRadius: "var(--radius-full)", fontSize: "var(--font-size-xs)",
          ...(on.includes(d) ? { background: "var(--color-background-blue)", color: "var(--color-text-blue)", fontWeight: "var(--font-weight-semibold)" } : { color: "var(--color-text-secondary)" }),
        }}>{WEEK.includes(d) ? d[0] : d}</span>
      ))}
    </HStack>
  );
}

const Meets = ({ m, week }: { m: Meeting; week: string[] }) => (m.days && m.start ? (
  <HStack gap={2} vAlign="center" wrap="wrap"><Days days={m.days} week={week} /><Text weight="semibold" hasTabularNumbers>{`${m.start}–${m.end}`}</Text></HStack>
) : <Text>{when(m)}</Text>);

/** The building a kind is likeliest in, with its odds; the next likeliest are in Sources. */
const Place = ({ at: [best] }: Guess) => (
  <Guessed icon={MapPin} what="Only the building is a guess" why={`The university lists the days, times and seats, but not where these meet. ${best.in.join(" or ")} goes by past terms: guesses like it were right ${odds(best)} of the time.`}>
    <Text>{named(best, ui.get().buildings)}</Text><Text color="secondary" hasTabularNumbers textWrap="nowrap">{` ${odds(best)} likely`}</Text>
  </Guessed>
);

interface Props { where: Where | null; cleared: string | undefined; today: string; offices: Record<string, Office> | undefined; staff: Record<string, Person> | undefined; onPerson: (p: Person) => void }

function Row({ s, week, cleared, today, offices, staff, onPerson }: Props & { s: Section; week: string[] }) {
  const teacher = (n: string) => {
    const p = staff?.[n];
    return p ? <Link href={cardQuery({ card: "person", id: personId(p) })} onClick={(e) => (e.preventDefault(), onPerson(p))}>{n}</Link>
      : <Link href={rateUrl(n)} isExternalLink color="primary" tooltip="Search Rate My Professors">{n}</Link>;
  };
  const status = s.seats?.status ?? s.status, who = instructors(s);
  // a big lab has 16 teachers: only one with an office takes a line
  const rest = who.filter((n) => !offices?.[n]), short = [aside(s), s.seats && waitLine(s.seats, cleared, today)].filter(Boolean).join(" · "), kept = s.seats ? reservedLines(s.seats, today) : [];
  return (
    <ListItem align="first-line" label={<VStack gap={1}>{[...new Map(s.meetings.map((m) => [when(m), m]))].map(([k, m]) => <Meets key={k} m={m} week={week} />)}</VStack>}
      description={short || kept.length || who.length ? (
        <VStack>
          {who.map((n) => offices?.[n] && <Text key={n} color="secondary">{teacher(n)}<OfficeLine office={offices[n]} /></Text>)}
          {(rest.length > 0 || short) && (
            <HStack wrap="wrap" style={{ columnGap: "var(--spacing-3)" }}>
              {rest.length > 0 && <Text color="secondary">{rest.map((n, i) => <Fragment key={n}>{i > 0 && ", "}{teacher(n)}</Fragment>)}</Text>}
              {short && <Text color="secondary" hasTabularNumbers>{short}</Text>}
            </HStack>
          )}
          {kept.map((l) => <Text key={l} color="secondary" hasTabularNumbers>{l}</Text>)}
        </VStack>) : undefined}
      startContent={<VStack width="2rem"><Text color="secondary" hasTabularNumbers>{s.section}</Text></VStack>}
      endContent={!status ? undefined : NOT_OPEN[status] ? <Token size="sm" {...NOT_OPEN[status]} /> : <Text type="supporting" hasTabularNumbers textWrap="nowrap">{(s.seats && seatsFree(s.seats)) || status}</Text>} />
  );
}

/** One kind's sections. open: where a phone's sheet opens to. */
function Kind({ k, list, open, ...rest }: Props & { k: string; list: Section[]; open: boolean }) {
  const [all, setAll] = useState(false), guess = guessed(rest.where, list)[0]?.g;
  const week = weekOf(list);
  const shown = all || list.length <= FEW + 1 ? list : list.slice(0, FEW);
  return (
    <VStack gap={1} hAlign="stretch" data-peek={open ? "open" : undefined}>
      <List density="compact" edge="flush" header={
        <HStack gap={2} vAlign="center" justify="between" wrap="wrap">
          <Text weight="semibold">{KINDS[k] ?? k}</Text>
          {guess ? <Place {...guess} /> : list.some((s) => s.location === MAIN) && <Text type="supporting">Building not published</Text>}
        </HStack>}>
        {shown.map((s) => <Row key={s.section} s={s} week={week} {...rest} />)}
      </List>
      {shown.length < list.length && <Button size={size} variant="ghost" label={`Show all ${list.length} ${(KINDS[k] ?? "sections").toLowerCase()}`} onClick={() => setAll(true)} />}
    </VStack>
  );
}

/** A list per kind (lectures, tutorials...) in the order the class search gives them. */
export const Sections = ({ sections, ...rest }: Props & { sections: Section[] }) => [...new Set(sections.map((s) => s.component))].map((k, i) => (
  <Kind key={k} k={k} list={sections.filter((s) => s.component === k)} open={!i} {...rest} />
));
