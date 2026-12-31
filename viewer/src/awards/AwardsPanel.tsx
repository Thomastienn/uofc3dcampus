// Every undergraduate award to browse (list.ts), opened from More under the search field or by a search for scholarships: words, behind
// one button a filter for each thing that decides who can get one, a switch for those open now, and the list, read like a price list. A tap opens the award in the same panel, and back returns to the same place.
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { Selector } from "@astryxdesign/core/Selector";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { ToggleButton } from "@astryxdesign/core/ToggleButton";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { VStack } from "@astryxdesign/core/VStack";
import { CalendarClock, Check, Clock, SlidersHorizontal } from "lucide-react";
import { useDeferredValue, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cardQuery } from "../camera/cardLink";
import { campusIso } from "../campus/facts/hours/hours";
import { Sources } from "../campus/facts/Sources";
import { readOn } from "../campus/facts/sources";
import { sceneDate } from "../life/clock";
import { Header, size } from "../ui/Header";
import { scroller } from "../ui/card/scroller";
import { AwardCard } from "./AwardCard";
import { closing, FILTERS, findAwards, isOpen, loadAwards, OPEN_NOW, pickedText, priceOf, type Award, type AwardsFile, type Picked } from "./list";

const ROWS = 30;
/** Stands for no pick: a Selector's value is a string. */
const ANY = "";

/** What an award pays, at the left of its row. Its button has the value whole. */
function Price({ value }: { value: string }) {
  const { pays, notes } = priceOf(value);
  return <VStack width="4.5rem" paddingBlockStart={pays ? 0 : 0.5} aria-hidden>{pays && <Text weight="semibold" hasTabularNumbers>{pays}</Text>}{notes.map((x) => <Text key={x} type="supporting" color="secondary">{x}</Text>)}</VStack>;
}

/** find: what the field starts with; pick: the filters. award: the one open first (camera/cardLink.ts). onDates: opens the Registrar's award dates. */
export function AwardsPanel({ find, pick = {}, award = null, onDates, onClose }: { find: string; pick?: Picked; award?: Award | null; onDates: () => void; onClose: () => void }) {
  const [file, setFile] = useState<AwardsFile | null>(), [q, setQ] = useState(find), [picked, setPicked] = useState(pick), [more, setMore] = useState(ROWS), [open, setOpen] = useState(award);
  const [filters, setFilters] = useState(false), set = FILTERS.filter((f) => picked[f.id]).length;
  useEffect(() => void loadAwards().then(setFile), []);
  const today = campusIso(sceneDate(location.search)).slice(0, 10), dq = useDeferredValue(q);
  const found = useMemo(() => (file ? findAwards(file.awards, dq, picked, today).filter((a) => !picked.open || isOpen(a, file.applications, today)) : []), [file, dq, picked, today]);
  const body = useRef<HTMLDivElement>(null), top = useRef(0);
  // an award starts at its top, and the list is where it was left; void, as a newer Chrome returns a promise, which React takes for a clean-up
  useLayoutEffect(() => void scroller(body.current)?.scrollTo(0, open ? 0 : top.current), [open]);
  if (open && file) return <VStack ref={body}><AwardCard award={open} file={file} today={today} onBack={() => setOpen(null)} onClose={onClose} /></VStack>;
  return (
    <VStack gap={4} ref={body}>
      <VStack gap={3} data-peek>
        <Header title="Scholarships and awards" sub={file ? `${found.length < file.awards.length ? `${found.length.toLocaleString("en-CA")} of ` : ""}${file.awards.length.toLocaleString("en-CA")} for undergraduates` : file === null ? "Could not load the awards. Check your connection." : "Loading…"} share={cardQuery({ card: "list", id: "awards", q: q.trim(), kind: pickedText(picked) })} onClose={onClose} />
        <TextInput size={size} width="100%" label="Search the awards" isLabelHidden type="search" startIcon="search" hasClear placeholder="Name, subject or need" value={q} onChange={(v) => (setQ(v), setMore(ROWS))} />
        <HStack gap={2} wrap="wrap">
          <Button size={size} className="ui-filter" label={set ? `Filters, ${set} set` : "Filters"} icon={<SlidersHorizontal size={18} />} aria-expanded={filters} onClick={() => setFilters(!filters)} />
          <ToggleButton size={size} label={OPEN_NOW} className="ui-filter" icon={<Clock size={16} />} pressedIcon={<Check size={16} />} isPressed={!!picked.open} onPressedChange={(open) => (setPicked({ ...picked, open }), setMore(ROWS))} />
        </HStack>
        {filters && <HStack gap={2} wrap="wrap">
          {FILTERS.map((f) => (
            <Selector key={f.id} size={size} label={f.label} isLabelHidden value={picked[f.id] ?? ANY} options={[{ value: ANY, label: f.any }, ...f.options.map((o) => ({ value: o, label: f.id === "years" && /^\d/.test(o) ? `${o} year` : o }))]}
              onChange={(v) => (setPicked({ ...picked, [f.id]: v || undefined }), setMore(ROWS))} />
          ))}
        </HStack>}
      </VStack>
      {file && (
        <>
          <List density="balanced" edge="flush">
            {found.slice(0, more).map((a, i) => {
              const { say, state } = closing(a, file.applications, today), facts = [a.pages && "Students’ Union", picked.faculties && a.majors && !a.faculties && "Some majors only"].filter(Boolean).join(" · ");
              return (
                <ListItem key={a.id} data-peek={i === Math.min(2, found.length - 1) ? "open" : undefined} align="start" startContent={<Price value={a.value} />}
                  label={<><Text maxLines={2}>{a.name}</Text>{a.value && <VisuallyHidden>{`, ${a.value}`}</VisuallyHidden>}</>}
                  description={(say || facts) && <>{say && <span style={state && { color: `var(--color-icon-${state === "past" ? "red" : "orange"})` }}>{say}</span>}{say && facts && " · "}{facts}</>}
                  onClick={() => ((top.current = scroller(body.current)?.scrollTop ?? 0), setOpen(a))} />
              );
            })}
          </List>
          {!found.length && <Text color="secondary" data-peek="open">No award here fits all of that. Take a filter off, or use fewer words.</Text>}
          {found.length > more && <Button size={size} label={`Show more (${(found.length - more).toLocaleString("en-CA")})`} onClick={() => setMore(more + ROWS)} />}
          <Button size={size} variant="ghost" label="Award dates" icon={<CalendarClock size={18} />} onClick={onDates} />
          <VStack gap={1}>
            <Text type="supporting">Graduate students: see the <Link href="https://iac01.ucalgary.ca/FGSA/Public/PublicHome.aspx" isExternalLink>Graduate Awards Database</Link></Text>
            <Sources list={file.credits.map((c) => ({ what: c.what, kind: "fact", source: c.source, url: c.url, date: readOn(file.fetched) }))} />
          </VStack>
        </>
      )}
    </VStack>
  );
}
