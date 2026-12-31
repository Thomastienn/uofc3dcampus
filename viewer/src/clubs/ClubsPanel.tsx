// The student clubs (list.ts), opened from More under the search field or by a club's row in search: the categories they are under as a grid
// of icons, like search's topics, then those with a room. A tap on an icon lists its clubs, and one on a club opens what it does (ClubRows.tsx).
import { Button } from "@astryxdesign/core/Button";
import { Grid } from "@astryxdesign/core/Grid";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { MapPinned } from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cardQuery } from "../camera/cardLink";
import { Sources } from "../campus/facts/Sources";
import { readOn } from "../campus/facts/sources";
import type { Listed } from "../events/events";
import { loadPlaces, placeRef } from "../map/places/places";
import { noticeDay } from "../notices/NoticesPanel";
import { Disc } from "../ui/card/Disc";
import { scroller } from "../ui/card/scroller";
import { Header, size } from "../ui/Header";
import { CLUB } from "../ui/search/topics";
import { actions, type PoiRef } from "../ui/store";
import { ClubRows, lookOf, type Row } from "./ClubRows";
import { byLetter, current, findClubs, kindsOf, loadClubs, shortName, SU_LIST, type ClubsFile } from "./list";

/** What App holds of the list, so it is the same after an event or a room of a club. club: what the field holds; kind: the category open, or "all"; open: the club whose row is open, "" once it is closed. */
export interface ClubsAt { club: string; kind?: string; open?: string; top?: number }

/** routed: a route is on, whose panel would cover the pins' list. */
export function ClubsPanel({ at, onAt, onEvent, routed, onClose }: { at: ClubsAt; onAt: (at: ClubsAt) => void; onEvent: (e: Listed) => void; routed: boolean; onClose: () => void }) {
  const { club: q, kind } = at, body = useRef<HTMLDivElement>(null);
  const [file, setFile] = useState<ClubsFile | null>(), [places, setPlaces] = useState<PoiRef[]>([]);
  const setOpen = (kind?: string) => onAt({ club: q, kind });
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
  const rows = useMemo(() => letters.flatMap(([, rs]) => rs), [letters]), kinds = useMemo(() => kindsOf(rows).sort(([, a], [, b]) => b - a), [rows]);
  // a link may name a category there is none of
  const open = kind === "all" || kinds.some(([k]) => k === kind) ? kind : undefined;
  const found = useMemo(() => (q.trim() ? findClubs(rows, q) : null), [rows, q]), listed = found && !found.asked ? found.hits : null;
  // a page starts at its top, not where the one before was scrolled to, and where it was left once Back leads to it
  useLayoutEffect(() => { if (file) scroller(body.current)?.scrollTo(0, at.top ?? 0); }, [file, places, open]);
  const leave = () => onAt({ ...at, top: scroller(body.current)?.scrollTop });
  const row = { open: at.open ?? "", onOpen: (open: string) => onAt({ ...at, open }), onEvent: (e: Listed) => (leave(), onEvent(e)), onRoom: (room: PoiRef) => (leave(), actions.pickRoom(room)) };
  if (open) {
    const mine = rows.filter((r) => r.kinds?.includes(open));
    return (
      <VStack gap={4} ref={body}>
        <VStack data-peek><Header title={open === "all" ? "All clubs" : open} sub={`${(open === "all" ? rows : mine).length} clubs`} share={cardQuery({ card: "list", id: "clubs", kind: open })} back={() => setOpen()} onClose={onClose} /></VStack>
        {open === "all" ? letters.map(([letter, rs], i) => <ClubRows key={letter} mixed title={letter} rows={rs} peek={i ? undefined : 3} {...row} />) : <ClubRows rows={mine} peek={4} {...row} />}
      </VStack>
    );
  }
  const only = listed?.find((r) => r.name === q.trim() || listed.length === 1)?.name;
  return (
    <VStack gap={4} ref={body}>
      <VStack gap={2} data-peek>
        <Header title="Student clubs" share={cardQuery({ card: "list", id: "clubs", q: q.trim() })} onClose={onClose}
          more={[!routed && !!places.length && { label: "Show rooms on map", icon: MapPinned, onClick: () => (actions.dropPlace(), actions.showAll(CLUB)) }]} />
        <TextInput size={size} width="100%" label="Search the clubs" isLabelHidden type="search" startIcon="search" hasClear placeholder="Name or what it does" value={q} onChange={(club) => onAt({ club })} />
      </VStack>
      {listed ? !!listed.length && <ClubRows rows={listed} mixed peek={3} {...row} open={at.open ?? only ?? ""} /> : !!rows.length && (
        <>
          <Grid columns={4} gap={1} className="ui-tiles">
            {kinds.map(([k]) => {
              const { label, icon, hue } = lookOf(k);
              return <Button key={k} variant="ghost" label={label} className="ui-topic" icon={<Disc icon={icon} hue={hue} size="lg" />} onClick={() => setOpen(k)} />;
            })}
          </Grid>
          {!!places.length && <ClubRows title="With a room" rows={rows.filter((r) => r.room)} mixed peek={1} {...row} />}
          <Button size={size} label="All clubs, A to Z" onClick={() => setOpen("all")} />
        </>
      )}
      {file !== undefined && !(listed ?? rows).length && <Text color="secondary" data-peek="open">{rows.length ? `No club here says “${q.trim()}”.` : "Could not load the clubs."}</Text>}
      {file && <Sources list={[{ what: "Clubs and what each says it does", kind: "fact", source: "Students’ Union, ClubHub", url: SU_LIST, date: readOn(file.read), note: "A club can be under more than one category." }]} />}
    </VStack>
  );
}
