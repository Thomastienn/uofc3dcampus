// Every room and space to book, the library's and engineering's (bookable.ts), opened by the Book a room topic or from search: a day to pick, how many of each
// kind are free on it, and under a kind the free hours of each of its rooms as a bar. A tap on one opens the room's card on that day, or its booking page.
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { Clapperboard, Cpu, KeyRound, Monitor, NotebookPen, Presentation, RectangleGoggles, Shapes, type LucideIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cardQuery } from "../camera/cardLink";
import { mins } from "../courses/courses";
import { DayStrip } from "../dates/strips/DayStrip";
import { GroupRow, toggled } from "../map/places/cards/GroupRow";
import { Disc } from "../ui/card/Disc";
import { Guess } from "../ui/card/Guess";
import { useTop } from "../ui/card/kept";
import { Header, size } from "../ui/Header";
import { ui } from "../ui/store";
import { itemGroups, listItems, loadBookable, type Bookable, type Item } from "./bookable";
import { BookRow } from "./BookHits";
import { useGrids } from "./BookSection";
import { calgaryNow, freeByDay, hoursOn, joined, week } from "./slots";
import { loadMine } from "./visitor";
import "./booking.css";

/** The list as it was left, for who comes back from a room's card: its day, its groups open, and how far down it was (kept.ts); and what it lists, so it is that long at once. */
let left: { day?: string; opened: ReadonlySet<string> } = { opened: new Set() }, data: Bookable | null = null;

/** What a kind of room is for, by its name. */
const KINDS: [RegExp, LucideIcon][] = [[/meeting/i, Presentation], [/workroom|study/i, NotebookPen], [/virtual/i, RectangleGoggles], [/a\/v|video/i, Clapperboard], [/lab|high perf/i, Cpu], [/mac|pc|workstation/i, Monitor]];
const iconOf = (kind: string) => KINDS.find(([re]) => re.test(kind))?.[1] ?? KeyRound;

/** Hours of a day as a bar, a cell each from the first to the last there are, the free ones filled. free: "10:00–13:00". */
function Hours({ free, span: [from, to] }: { free: string[]; span: [number, number] }) {
  const at = (min: number) => `${((min - from) / (to - from)) * 100}%`;
  return (
    <span className="book-hours" role="img" aria-label={free.length ? `Free ${free.join(", ")}` : "Nothing free"} style={{ backgroundSize: `${100 / ((to - from) / 60)}% 100%` }}>
      {free.map((h) => { const [a, b] = h.split("–").map(mins); return <i key={h} style={{ insetInlineStart: at(a), width: `${(((b || 1440) - a) / (to - from)) * 100}%` }} />; })}
    </span>
  );
}
/** The times over a kind's bars: the first and the last, and every third hour that has room between. */
function Scale({ span: [from, to] }: { span: [number, number] }) {
  const share = (min: number) => (min - from) / (to - from), between = Array.from({ length: 8 }, (_, i) => i * 180).filter((m) => share(m) > 0.2 && share(m) < 0.8), say = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:00`;
  return (
    <span className="book-scale" aria-hidden>
      <span>{say(from)}</span>
      {between.map((m) => <span key={m} style={{ insetInlineStart: `${share(m) * 100}%`, translate: "-50%" }}>{say(m)}</span>)}
      <span style={{ insetInlineEnd: 0 }}>{say(to)}</span>
    </span>
  );
}

export function BookPanel({ find: q, onFind, onClose }: { /** what the field holds */ find: string; onFind: (q: string) => void; onClose: () => void }) {
  const [d, setD] = useState<Bookable | null | undefined>(data ?? undefined), body = useRef<HTMLDivElement>(null), [its] = useState(left);
  useEffect(() => void loadBookable().then((x) => setD((data = x))), []);
  useTop(body, its);
  const found = d ? listItems(d, q, (id) => ui.get().buildings.find((b) => b.id === id)?.name ?? "") : [], all = d?.items.length;
  return (
    <VStack gap={2} ref={body}>
      <VStack gap={3} data-peek>
        <Header title="Book a room" sub={d ? `${found.length === all ? all : `${found.length} of ${all}`} rooms and spaces · green is free` : d === null ? "Could not load the rooms. Check your connection." : "Loading…"} share={cardQuery({ card: "list", id: "book", q: q.trim() })} onClose={() => ((left = { opened: new Set() }), onClose())} />
        <TextInput size={size} width="100%" label="Search the rooms to book" isLabelHidden type="search" startIcon="search" hasClear placeholder="Name, building or “room for 6”" value={q} onChange={onFind} />
      </VStack>
      {d && (found.length ? <Rooms d={d} found={found} q={q.trim()} its={its} /> : <Text color="secondary" data-peek="open">{`Nothing to book matches “${q.trim()}”.`}</Text>)}
    </VStack>
  );
}

function Rooms({ d, found, q, its }: { d: Bookable; found: Item[]; q: string; its: typeof left }) {
  const [opened, setOpened] = useState(its.opened), [picked, setPicked] = useState(its.day), grids = useGrids(d, d.items), [mine] = useState(loadMine);
  const now = calgaryNow(), free = new Map(found.map((i) => [i.eid, freeByDay(grids?.get(i.gid) ?? [], i.eid, now, mine)])), on = (day: string, items: Item[]) => items.filter((i) => free.get(i.eid)!.has(day)).length;
  const days = week(now).map((day) => ({ day, n: on(day, found) })), day = days.find((x) => x.day === picked && x.n)?.day ?? days.find((x) => x.n)?.day ?? days[0].day;
  const groups = itemGroups(d, found).sort((a, b) => +!!on(day, b.items) - +!!on(day, a.items)), isRead = !!grids && [...grids.values()].some((g) => g);
  return (
    <VStack gap={2} paddingBlockStart={1}>
      {(!grids || isRead) && <DayStrip days={days} say={(n) => `${n} free`} hue="green" picked={day} onPick={(x) => setPicked((its.day = x))} />}
      <VStack gap={0}>
        {groups.map(({ id, title, items, same, line }, n) => {
          const isGuess = items.every((i) => i.guess), key = q ? `closed ${id}` : id, count = on(day, items); // open while something is searched, unless closed by hand
          return <GroupRow key={id} icon={<Disc icon={id ? iconOf(title) : Shapes} hue="green" />} title={title} line={<Text type="supporting" color="secondary">{line}</Text>} end={grids && (count ? <span className="book-free">{`${count} free`}</span> : items.every((i) => grids.get(i.gid)) ? "None free" : "Not loaded")} data-peek={n === Math.min(2, groups.length - 1) ? "open" : undefined}
            isOpen={opened.has(key) === (key === id)} onOpenChange={(on) => setOpened((its.opened = toggled(opened, key, on === (key === id))))} note={items.some((i) => i.guess) && <Text type="supporting" color="secondary">{isGuess ? <Guess>Location approximate</Guess> : <><Guess>Dashed</Guess>, location approximate</>}</Text>}
            rows={() => { const span = hoursOn([...new Set(items.map((i) => i.gid))].flatMap((gid) => grids?.get(gid) ?? []), day, now); return <>
              {span && <li aria-hidden className="book-top"><Scale span={span} /></li>}
              {[...items].sort((a, b) => +free.get(b.eid)!.has(day) - +free.get(a.eid)!.has(day)).map((i) => { const kind = d.groups[i.gid]?.name; return <BookRow key={i.eid} i={i} site={d.groups[i.gid]?.site} isPlain count={!same} guess={isGuess ? "none" : "dashes"} day={day} sub={id ? undefined : [kind !== i.name && kind, i.b].filter(Boolean).join(", ")}
                hours={span && (grids!.get(i.gid) ? <Hours free={joined(free.get(i.eid)!.get(day) ?? [])} span={span} /> : <Text type="supporting" color="secondary">Not loaded</Text>)} />; })}
            </>; }} />;
        })}
      </VStack>
    </VStack>
  );
}
