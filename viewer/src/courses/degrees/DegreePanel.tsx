// A degree's card: the courses its plan says to take in one year, term by term, as the university calendar suggests them; then, folded,
// the plan's notes on that year, the guides the faculty posts with the calendar's own page, what the plan says of itself and the sources.
import { Card } from "@astryxdesign/core/Card";
import { Collapsible, CollapsibleGroup } from "@astryxdesign/core/Collapsible";
import { Divider } from "@astryxdesign/core/Divider";
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Selector } from "@astryxdesign/core/Selector";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { VStack } from "@astryxdesign/core/VStack";
import { CalendarRange, ExternalLink, FileText, Info, Leaf, Snowflake, Sprout, StickyNote, Sun, type LucideIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cardQuery } from "../../camera/cardLink";
import { Sources } from "../../campus/facts/Sources";
import { firstOf } from "../../campus/facts/hints";
import { Disc } from "../../ui/card/Disc";
import { Fold } from "../../ui/card/Fold";
import { Header, size } from "../../ui/Header";
import { degreeCard, useLooked } from "../../ui/search/recent/cards";
import { scroller } from "../../ui/card/scroller";
import { loadCourses, type CourseIndex, type CourseRef } from "../courses";
import { countItems, courseRef, degreeSources, guideSay, linesOf, newestEdition, notesOf, planNames, titleOf, yearsOf, type Item, type Line, type Sets } from "./degrees";
import type { OpenDegree } from "./DegreeHits";

/** Beside its codes a title has a column of its own, so a term reads as a list to tick off. */
const CODE = 96;
/** A finger needs 44 px, and these rows are one line. */
const density = size === "lg" ? "spacious" : "compact";
const TERMS: Record<string, LucideIcon> = { Fall: Leaf, Winter: Snowflake, Spring: Sprout, Summer: Sun, "Spring/Summer": Sun };

/** onCourse: list, the one of the plan's lists the course was picked in. */
type Open = { ix: CourseIndex | null; onCourse: (c: CourseRef, row: Element, list?: string) => void };

function CourseRow({ code, join, ix, onCourse }: { code: string; join?: Line["join"] } & Open) {
  const c = courseRef(code, ix);
  // the drawn code stands outside the row's button, so the button's name says it
  return <ListItem align="first-line" startContent={<VStack width={CODE} aria-hidden><Text weight="semibold" hasTabularNumbers>{code}</Text></VStack>}
    label={<Text color="secondary">{join && `${join} `}<VisuallyHidden>{code} </VisuallyHidden>{c.title}</Text>} onClick={(e) => onCourse(c, e.currentTarget)} />;
}

/** What to take: a row per course, and words for the rest, which open to the list they choose from where there is one. Where one of several
 *  is enough they share a tinted box. */
function ItemRows({ item, times, sets, id, list, ...open }: { item: Item; times: number; sets: Sets; id: string; /** the list to show open */ list?: string } & Open) {
  const lines = linesOf(item, sets), choice = item.any.length > 1;
  // "One of" says it all for single courses. Beside a pair ("A and B, or C") each line says how it follows, and with no choice all are to take
  const said = choice && lines.some((l) => l.join === "and");
  const rows = lines.map((l, i) => {
    const own = `${id} ${i}`;
    if ("course" in l) return <CourseRow key={i} code={l.course} join={said ? l.join : undefined} {...open} />;
    const say = (
      <HStack gap={3} vAlign="center">
        <StackItem size="fill"><Text>{said && l.join && <Text color="secondary">{l.join} </Text>}{l.text}</Text></StackItem>
        {(l.units || times > 1) && <Text color="secondary" hasTabularNumbers>{[times > 1 && times, l.units].filter(Boolean).join(" × ").replaceAll(" ", "\u00a0")}</Text>}
      </HStack>
    );
    return <ListItem key={i} label={!l.courses.length ? say : (
      <Collapsible defaultIsOpen={list === own} trigger={say}>
        <List density={density} edge="flush">{l.courses.map((c) => <CourseRow key={c} code={c} {...open} onCourse={(ref, row) => open.onCourse(ref, row, own)} />)}</List>
      </Collapsible>
    )} />;
  });
  return !choice ? rows : (
    <ListItem label={
      <Card variant="muted" padding={2}>
        <List density={density} edge="flush" header={<Text type="label" color="secondary">One of</Text>}>{rows}</List>
      </Card>
    } />
  );
}

/** open: the plan and year shown, held by App, so they are still there when a course card closes. onBack: to the list it was opened from. */
export function DegreePanel({ open, onOpen, onBack, onClose, onCourse }: { open: OpenDegree; onOpen: (d: OpenDegree) => void; onBack?: () => void; onClose: () => void; onCourse: (c: CourseRef) => void }) {
  useLooked(degreeCard(open));
  const { file, program: p } = open, plan = p.plans[open.plan], { field, credential } = titleOf(p.name);
  const [ix, setIx] = useState<CourseIndex | null>(), body = useRef<HTMLDivElement>(null);
  useEffect(() => void loadCourses().then(setIx), []);
  // where it was, back from a course, else the top: once the titles are in, as each adds a line, and two frames on, as a phone's sheet scrolls to its top while it takes this card's height
  useEffect(() => { if (ix !== undefined) requestAnimationFrame(() => requestAnimationFrame(() => scroller(body.current)?.scrollTo(0, open.top ?? 0))); }, [ix !== undefined]);
  const years = plan ? yearsOf(plan) : [], year = open.year ?? years[0], terms = plan?.terms.filter((t) => t.year === year) ?? [];
  const names = planNames(p), newest = newestEdition(file), notes = notesOf(terms, file.sets);
  /** The faculty's guides, then the program's page in the calendar under the words given. */
  const pages = (label: string, sub: string) => (
    <List edge="flush" density={density}>
      {p.guides.map((g) => { const { label, sub } = guideSay(g, newest); return <LinkRow key={g.url} label={label} sub={sub} href={g.url} hasDisc={!plan} />; })}
      <LinkRow label={label} sub={sub} href={p.url} hasDisc={!plan} />
    </List>
  );
  return (
    <VStack gap={4} ref={body}>
      <VStack gap={3} data-peek>
        <Header title={field} sub={credential} share={cardQuery({ card: "degree", id: p.code, plan: open.plan ? plan.name : undefined })} back={onBack} onClose={onClose} />
        {names.length > 1 && <Selector size={size} label="Plan" isLabelHidden value={String(open.plan)} hasSearch={names.length > 10} options={names.map((label, i) => ({ value: String(i), label }))}
          // whole, as long names differ at their end
          renderOption={(o) => <VStack paddingBlock={1}><Text>{o.label}</Text></VStack>}
          onChange={(v) => v && onOpen({ ...open, plan: +v, year: yearsOf(p.plans[+v]).includes(year) ? year : undefined, top: undefined, list: undefined })} />}
        {years.length > 1 && (
          <SegmentedControl label="Year" layout="fill" size={size} className="seg-fit" value={String(year)} onChange={(v) => onOpen({ ...open, year: +v, top: undefined, list: undefined })}>
            {years.map((y) => <SegmentedControlItem key={y} value={String(y)} label={`Year ${y}`} />)}
          </SegmentedControl>
        )}
        {years.length === 1 && <Text weight="semibold">{`Year ${year}`}</Text>}
        {plan ? <Text type="supporting">{p.guides.length ? "A suggested order. The faculty's guide can differ." : "A suggested order, not a fixed schedule."}</Text>
          : <Text>The calendar gives no year-by-year plan for this program.</Text>}
      </VStack>
      {terms.map((t, i) => (
        // keyed so an open list closes on another year or plan. The first term is what the sheet opens down to
        <List key={`${open.plan} ${year} ${i}`} data-peek={i ? undefined : "open"} edge="flush" density={density} header={
          <HStack gap={3} vAlign="center">
            <Disc icon={TERMS[t.term ?? ""] ?? CalendarRange} hue="blue" />
            <VStack gap={0}>
              <Text weight="semibold">{!t.term || t.term === "Any" ? "Any term" : t.term}</Text>
              {!t.term && <Text type="supporting">The plan gives the year, not the term.</Text>}
            </VStack>
          </HStack>}>
          {countItems(t.items, file.sets).map(({ item, times }, j) => <ItemRows key={j} id={`${i} ${j}`} list={open.list} item={item} times={times} sets={file.sets} ix={ix ?? null}
            onCourse={(c, row, list) => (onOpen({ ...open, top: scroller(row)?.scrollTop, list }), onCourse(c))} />)}
        </List>
      ))}
      {/* with no plan the pages are all there is to open, so no fold holds them */}
      {!plan && <VStack data-peek="open">{pages("All requirements", "University calendar")}</VStack>}
      <Divider />
      <VStack>
        <CollapsibleGroup key={`${p.code} ${open.plan}`} hasDividers density={size === "lg" ? "spacious" : "balanced"} type="multiple">
          {notes.length > 0 && (
            <Fold value="notes" icon={StickyNote} title={`Notes on year ${year}`} hint={firstOf(`Notes on year ${year}`, [...new Set(notes.flatMap((n) => n.on))])}>
              <VStack gap={3} paddingBlock={2}>
                {notes.map(({ note, on }) => <VStack key={note} gap={0}><Text weight="semibold">{on.join(", ")}</Text><Text color="secondary">{note}</Text></VStack>)}
              </VStack>
            </Fold>
          )}
          {plan && <Fold value="guides" icon={FileText} title="All requirements" hint={p.guides.length ? "Guides and calendar" : "University calendar"}>{pages("University calendar", "The program's page")}</Fold>}
          {plan?.note && (
            <Fold value="about" icon={Info} title="About this plan" hint="The calendar's notes">
              <VStack gap={2} paddingBlock={2}>{plan.note.split("\n").map((x, i) => <Text key={i}>{x}</Text>)}</VStack>
            </Fold>
          )}
          <Sources list={degreeSources(file, p)} />
        </CollapsibleGroup>
      </VStack>
    </VStack>
  );
}

/** hasDisc: on its own on the card, not in a fold that has the icon. */
const LinkRow = ({ label, sub, href, hasDisc }: { label: string; sub: string; href: string; hasDisc: boolean }) => (
  <ListItem startContent={hasDisc && <Disc icon={FileText} hue="blue" />} label={label}description={sub || undefined} href={href} target="_blank" rel="noopener noreferrer" endContent={<ExternalLink size={16} aria-hidden />} />
);
