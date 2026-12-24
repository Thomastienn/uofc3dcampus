// A degree's card: the courses its plan says to take in one year, term by term, as the university calendar suggests them; then what
// the plan says of itself, the guides the faculty posts, the calendar's own page and the sources.
import { Button } from "@astryxdesign/core/Button";
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { IconButton } from "@astryxdesign/core/IconButton";
import { List, ListItem } from "@astryxdesign/core/List";
import { Popover } from "@astryxdesign/core/Popover";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Selector } from "@astryxdesign/core/Selector";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { ExternalLink, FileText, Info } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Sources } from "../../campus/facts/Sources";
import { Fold } from "../../ui/card/Fold";
import { Header, size } from "../../ui/Header";
import { loadCourses, type CourseIndex, type CourseRef } from "../courses";
import { courseRef, degreeSources, guideSay, linesOf, newestEdition, planNames, titleOf, yearsOf, type Item, type Line, type Sets } from "./degrees";
import type { OpenDegree } from "./DegreeHits";

/** Longer notes wait behind a tap: many plans repeat one under half their rows. */
const SHORT = 60;

/** onCourse: list, the one of the plan's lists the course was picked in. */
type Open = { ix: CourseIndex | null; onCourse: (c: CourseRef, row: Element, list?: string) => void };

const Quiet = ({ children }: { children: string }) => <Text type="supporting" color="secondary">{children}</Text>;

function CourseRow({ code, join, note, ix, onCourse }: { code: string; join?: Line["join"]; note?: string } & Open) {
  const c = courseRef(code, ix), long = note && note.length > SHORT;
  return <ListItem label={<>{join && <Text color="secondary">{join} </Text>}{code}</>}
    description={<VStack gap={0}><Quiet>{c.title}</Quiet>{note && !long && <Quiet>{note}</Quiet>}</VStack>}
    endContent={long && (
      <Popover label={`Note on ${code}`} alignment="end" width={280} content={<Text type="supporting">{note}</Text>}>
        <IconButton size={size} variant="ghost" label={`Note on ${code}`} icon={<Info size={16} color="var(--color-icon-secondary)" />} />
      </Popover>
    )}
    onClick={(e) => onCourse(c, e.currentTarget)} />;
}

/** What to take: a row per course, and words for the rest, which open to their note and to the list they choose from, where there is one. */
function ItemRows({ item, sets, id, list, ...open }: { item: Item; sets: Sets; id: string; /** the list to show open */ list?: string } & Open) {
  return linesOf(item, sets).map((l, i, all) => {
    const note = i === all.length - 1 ? item.note : undefined, long = note && note.length > SHORT, own = `${id} ${i}`;
    if ("course" in l) return <CourseRow key={i} code={l.course} join={l.join} note={note} {...open} />;
    const say = <VStack gap={0}><Text>{l.join && <Text color="secondary">{l.join} </Text>}{l.text}</Text>{note && !long && <Quiet>{note}</Quiet>}</VStack>;
    return <ListItem key={i} label={!l.courses.length && !long ? say : (
      <Collapsible defaultIsOpen={list === own} trigger={say}>
        {long && <Quiet>{note}</Quiet>}
        {l.courses.length > 0 && <List density="compact">{l.courses.map((c) => <CourseRow key={c} code={c} {...open} onCourse={(ref, row) => open.onCourse(ref, row, own)} />)}</List>}
      </Collapsible>
    )} />;
  });
}

/** open: the plan and year shown, held by App, so they are still there when a course card closes. */
export function DegreePanel({ open, onOpen, onClose, onCourse }: { open: OpenDegree; onOpen: (d: OpenDegree) => void; onClose: () => void; onCourse: (c: CourseRef) => void }) {
  const { file, program: p } = open, plan = p.plans[open.plan], { field, credential } = titleOf(p.name);
  const [ix, setIx] = useState<CourseIndex | null>(), body = useRef<HTMLDivElement>(null);
  useEffect(() => void loadCourses().then(setIx), []);
  // where it was, back from a course, else the top: once the titles are in, as each adds a line, and two frames on, as a phone's sheet scrolls to its top while it takes this card's height
  useEffect(() => { if (ix !== undefined) requestAnimationFrame(() => requestAnimationFrame(() => scroller(body.current)?.scrollTo(0, open.top ?? 0))); }, [ix !== undefined]);
  const years = plan ? yearsOf(plan) : [], year = open.year ?? years[0], terms = plan?.terms.filter((t) => t.year === year) ?? [];
  const names = planNames(p), newest = newestEdition(file);
  const guides = p.guides.length > 0 && (
    <Fold key={p.code} defaultIsOpen={!plan} icon={FileText} hue="blue" title="Faculty guides" hint={`PDF, ${[...new Set(p.guides.map((g) => g.edition))].join(", ")}`}>
      <List edge="flush">
        {p.guides.map((g) => { const { label, sub } = guideSay(g, newest);
          return <ListItem key={g.url} label={label} description={sub && <Quiet>{sub}</Quiet>} href={g.url} target="_blank" rel="noopener noreferrer" endContent={<ExternalLink size={16} aria-hidden />} />; })}
      </List>
    </Fold>
  );
  return (
    <VStack gap={4} ref={body}>
      <VStack gap={3} data-peek>
        <Header title={field} sub={credential} onClose={onClose} />
        {plan ? <Text type="supporting">{`A suggested order, not a fixed schedule.${guides ? " The faculty's own guide, below, can differ." : ""}`}</Text> : <Text>The calendar gives no year-by-year plan for this program.</Text>}
        {names.length > 1 && <Selector size={size} label="Plan" value={String(open.plan)} hasSearch={names.length > 10} options={names.map((label, i) => ({ value: String(i), label }))}
          // whole, as long names differ at their end
          renderOption={(o) => <VStack paddingBlock={1}><Text>{o.label}</Text></VStack>}
          onChange={(v) => v && onOpen({ ...open, plan: +v, year: yearsOf(p.plans[+v]).includes(year) ? year : undefined, top: undefined, list: undefined })} />}
        {years.length > 1 && (
          <SegmentedControl label="Year" layout="fill" size={size} className="seg-fit" value={String(year)} onChange={(v) => onOpen({ ...open, year: +v, top: undefined, list: undefined })}>
            {years.map((y) => <SegmentedControlItem key={y} value={String(y)} label={`Year ${y}`} />)}
          </SegmentedControl>
        )}
        {years.length === 1 && <Text weight="semibold">{`Year ${year}`}</Text>}
        {plan && terms.every((t) => !t.term) && <Text type="supporting">The plan gives the year, not the term.</Text>}
      </VStack>
      {terms.map((t, i) => (
        // keyed so an open list closes on another year or plan. The first term is what the sheet opens down to
        <List key={`${open.plan} ${year} ${i}`} data-peek={i ? undefined : "open"} edge="flush" density="compact" header={t.term && <Text weight="semibold">{t.term === "Any" ? "Any term" : t.term}</Text>}>
          {t.items.map((item, j) => <ItemRows key={j} id={`${i} ${j}`} list={open.list} item={item} sets={file.sets} ix={ix ?? null}
            onCourse={(c, row, list) => (onOpen({ ...open, top: scroller(row)?.scrollTop, list }), onCourse(c))} />)}
        </List>
      ))}
      {plan?.note && (
        <Fold key={open.plan} defaultIsOpen={false} icon={Info} hue="cyan" title="About this plan" hint={plan.note.split("\n")[0]}>
          <VStack gap={2} paddingBlock={2}>{plan.note.split("\n").map((x, i) => <Text key={i} type="supporting">{x}</Text>)}</VStack>
        </Fold>
      )}
      <VStack gap={4} data-peek={plan ? undefined : "open"}>
        {guides}
        <Button size={size} variant="secondary" label="All requirements in the calendar" icon={<ExternalLink size={16} />} href={p.url} target="_blank" rel="noopener noreferrer" />
      </VStack>
      <Sources list={degreeSources(file, p)} />
    </VStack>
  );
}

/** What scrolls the card: the sheet on a phone, the card beside the map on a desktop. */
function scroller(of: Element | null): Element | null {
  let e = of;
  while (e && !(/auto|scroll/.test(getComputedStyle(e).overflowY) && e.scrollHeight > e.clientHeight)) e = e.parentElement;
  return e;
}
