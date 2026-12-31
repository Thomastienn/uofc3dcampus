// The student clubs (list.ts), opened from More under the search field or by a club's row in search: the categories they are under, then
// those with a room. A tap on a category lists its clubs, and one on a club opens what it does (ClubRows.tsx).
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { Briefcase, Dices, Flame, Globe, GraduationCap, HeartHandshake, Landmark, Leaf, MapPinned, Sigma, Users, Volleyball, type LucideIcon } from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cardQuery } from "../camera/cardLink";
import { readOn } from "../campus/facts/sources";
import type { Listed } from "../events/events";
import { loadPlaces, placeRef } from "../map/places/places";
import { noticeDay } from "../notices/NoticesPanel";
import { Disc, type Hue } from "../ui/card/Disc";
import { Header, size } from "../ui/Header";
import { CLUB } from "../ui/search/topics";
import { actions, type PoiRef } from "../ui/store";
import { ClubRows, type Row } from "./ClubRows";
import { byLetter, current, findClubs, kindsOf, loadClubs, shortName, SU_LIST, type ClubsFile } from "./list";

/** An icon and a colour for each category the list has; a new one gets the clubs' own. */
const LOOK: Record<string, [LucideIcon, Hue]> = {
  "Academic": [GraduationCap, "blue"], "Activism / Service": [HeartHandshake, "cyan"], "Cultural / Ethnic": [Globe, "orange"], "Greek Letter Association": [Sigma, "purple"], "Haskayne": [Briefcase, "blue"],
  "Interest / Hobby": [Dices, "green"], "Political / Ideological": [Landmark, "purple"], "Religious / Spiritual": [Flame, "purple"], "Sports / Outdoors": [Volleyball, "teal"], "Sustainability": [Leaf, "green"],
};
const look = (kind: string): [LucideIcon, Hue] => LOOK[kind] ?? [Users, "pink"];

/** find: what the field holds; kind: the category open, or "all"; routed: a route is on, whose panel would cover the pins' list. */
export function ClubsPanel({ find: q, kind, onAt, onEvent, routed, onClose }: { find: string; kind?: string; onAt: (find: string, kind?: string) => void; onEvent: (e: Listed) => void; routed: boolean; onClose: () => void }) {
  const [file, setFile] = useState<ClubsFile | null>(), [places, setPlaces] = useState<PoiRef[]>([]);
  const setOpen = (kind?: string) => onAt(q, kind);
  useEffect(() => {
    void loadClubs().then(setFile);
    loadPlaces().then((p) => setPlaces(p.places.filter((x) => x.kind === CLUB).map(placeRef)), (e) => console.warn("no club rooms", e));
  }, []);
  const letters = useMemo(() => {
    const clubs = file ? current(file, noticeDay()) : [], room = new Map(places.map((p) => [p.name, p]));
    return byLetter<Row>([
      ...clubs.map((c) => ({ ...c, room: c.place ? room.get(c.place) : undefined })),
      ...places.filter((p) => !clubs.some((c) => c.place === p.name)).map((p) => ({ name: p.name, room: p })),
    ].map((r: Omit<Row, "label">) => ({ ...r, label: shortName(r.name) })));
  }, [places, file]);
  const rows = useMemo(() => letters.flatMap(([, rs]) => rs), [letters]), kinds = useMemo(() => kindsOf(rows), [rows]);
  // a link may name a category there is none of
  const open = kind === "all" || kinds.some(([k]) => k === kind) ? kind : undefined;
  const found = useMemo(() => (q.trim() ? findClubs(rows, q) : null), [rows, q]), listed = found && !found.asked ? found.hits : null;
  // a page starts at its top, not where the one before was scrolled to
  const top = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { for (let e = top.current?.parentElement; e; e = e.parentElement) if (e.scrollTop) e.scrollTop = 0; }, [open]);
  if (open) {
    const mine = rows.filter((r) => r.kinds?.includes(open)), [icon, hue] = look(open);
    return (
      <VStack gap={4} ref={top}>
        <VStack data-peek><Header title={open === "all" ? "All clubs" : open} sub={open === "all" ? undefined : `${mine.length} clubs under this category on ClubHub`} share={cardQuery({ card: "list", id: "clubs", kind: open })} back={() => setOpen()} onClose={onClose} /></VStack>
        {open === "all" ? letters.map(([letter, rs], i) => <ClubRows key={letter} title={letter} rows={rs} peek={i ? undefined : 3} onEvent={onEvent} />) : <ClubRows rows={mine} icon={icon} hue={hue} peek={4} onEvent={onEvent} />}
      </VStack>
    );
  }
  const only = listed?.find((r) => r.name === q.trim() || listed.length === 1)?.name;
  return (
    <VStack gap={4} ref={top}>
      <VStack gap={2} data-peek>
        <Header title="Student clubs" share={cardQuery({ card: "list", id: "clubs", q: q.trim() })} onClose={onClose}
          action={!routed && !!places.length && <IconButton size={size} label="Show rooms on map" tooltip="Show rooms on map" icon={<MapPinned size={18} />} variant="ghost" onClick={() => (actions.dropPlace(), actions.showAll(CLUB))} />} />
        <TextInput size={size} width="100%" label="Search the clubs" isLabelHidden type="search" startIcon="search" hasClear placeholder="Name or what it does" value={q} onChange={(q) => onAt(q)} />
      </VStack>
      {listed ? !!listed.length && <ClubRows rows={listed} first={only} peek={3} onEvent={onEvent} /> : !!rows.length && (
        <>
          {!!kinds.length && (
            <List density="balanced" edge="flush" header={<Heading level={3}>By category</Heading>}>
              {kinds.map(([k, n], i) => {
                const [icon, hue] = look(k);
                return <ListItem key={k} label={k} startContent={<Disc icon={icon} hue={hue} />} endContent={<Text color="secondary">{n}</Text>} data-peek={i === 3 ? "open" : undefined} onClick={() => setOpen(k)} />;
              })}
            </List>
          )}
          <Button size={size} label="All clubs, A to Z" onClick={() => setOpen("all")} />
          {!!places.length && <ClubRows title="With a room" rows={rows.filter((r) => r.room)} onEvent={onEvent} />}
        </>
      )}
      {file !== undefined && !(listed ?? rows).length && <Text color="secondary" data-peek="open">{rows.length ? `No club here says “${q.trim()}”.` : "Could not load the clubs."}</Text>}
      {file && (
        <Text type="supporting">
          From the <Link href={SU_LIST} isExternalLink>Students' Union's list of clubs</Link>{`, ${readOn(file.read)}. A club can be under more than one category.`}
        </Text>
      )}
    </VStack>
  );
}
