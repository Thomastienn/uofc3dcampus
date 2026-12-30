// The student clubs (list.ts), opened from More under the search field or by a club's row in search: what they are about as a grid of
// icons, like search's topics, then those with a room. A tap on an icon lists its clubs. A club's row opens its room's card, or else the
// Students' Union's page, which has what the club does.
import { Button } from "@astryxdesign/core/Button";
import { Grid } from "@astryxdesign/core/Grid";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { Token } from "@astryxdesign/core/Token";
import { VStack } from "@astryxdesign/core/VStack";
import { Dices, ExternalLink, Flame, Globe, GraduationCap, HeartHandshake, HeartPulse, MapPinned, Palette, Users, Volleyball, type LucideIcon } from "lucide-react";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cardQuery } from "../camera/cardLink";
import { Sources } from "../campus/facts/Sources";
import { readOn } from "../campus/facts/sources";
import { loadPlaces, placeRef } from "../map/places/places";
import { noticeDay } from "../notices/NoticesPanel";
import { Disc, type Hue } from "../ui/card/Disc";
import { Header, size } from "../ui/Header";
import { CLUB } from "../ui/search/topics";
import { actions, type PoiRef } from "../ui/store";
import { kindOf, type Kind } from "./kinds";
import { byLetter, current, findClubs, loadClubs, roomText, shortName, SU_LIST, type ClubsFile } from "./list";

/** A kind's name, icon and colour, the same on its tile and its clubs' rows; a club of no kind is gray. */
const LOOK: Record<Kind, { label: string; icon: LucideIcon; hue: Hue }> = {
  studies: { label: "Studies", icon: GraduationCap, hue: "blue" }, culture: { label: "Culture", icon: Globe, hue: "orange" },
  sports: { label: "Sports", icon: Volleyball, hue: "teal" }, arts: { label: "Arts", icon: Palette, hue: "pink" },
  hobbies: { label: "Hobbies", icon: Dices, hue: "green" }, health: { label: "Health", icon: HeartPulse, hue: "red" },
  causes: { label: "Causes", icon: HeartHandshake, hue: "cyan" }, faith: { label: "Faith", icon: Flame, hue: "purple" },
};
interface Row { name: string; short: string; kind?: Kind; place?: PoiRef }

/** peek: the row the sheet opens down to, so the map shows above it. plain: all of one kind, so no icon tells them apart. */
const Rows = ({ rows, title, peek = -1, plain }: { rows: Row[]; title?: string; peek?: number; plain?: boolean }) => (
  <List density="balanced" edge="flush" header={title && <Heading level={3}>{title}</Heading>}>
    {rows.map(({ name, short, kind, place }, i) => {
      const { icon, hue } = kind ? LOOK[kind] : { icon: Users, hue: undefined };
      const row = { label: <Text maxLines={2}>{short}</Text>, startContent: !plain && <Disc icon={icon} hue={hue} />, "data-peek": i === Math.min(peek, rows.length - 1) ? "open" : undefined };
      return place
        ? <ListItem key={name} {...row} endContent={<Token size="sm" label={roomText(place)} />} onClick={() => actions.pickRoom(place)} />
        : <ListItem key={name} {...row} endContent={<ExternalLink size={16} color="var(--color-icon-secondary)" aria-label="Opens the Students' Union's page" />}
            href={`${SU_LIST}?query=${encodeURIComponent(name)}`} target="_blank" />;
    })}
  </List>
);

/** find: what the field holds; kind: the page open; routed: a route is on, whose panel would cover the pins' list. */
export function ClubsPanel({ find: q, kind: open, onAt, routed, onClose }: { find: string; kind?: Kind | "all"; onAt: (find: string, kind?: Kind | "all") => void; routed: boolean; onClose: () => void }) {
  const [file, setFile] = useState<ClubsFile | null>(), [places, setPlaces] = useState<PoiRef[]>([]);
  const setOpen = (kind?: Kind | "all") => onAt(q, kind);
  useEffect(() => {
    void loadClubs().then(setFile);
    loadPlaces().then((p) => setPlaces(p.places.filter((x) => x.kind === CLUB).map(placeRef)), (e) => console.warn("no club rooms", e));
  }, []);
  // a page starts at its top, not where the one before was scrolled to
  const top = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => { for (let e = top.current?.parentElement; e; e = e.parentElement) if (e.scrollTop) e.scrollTop = 0; }, [open]);
  const letters = useMemo(() => byLetter<Row>([
    ...places.map((place) => ({ name: place.name, place })),
    ...(file ? current(file, noticeDay()) : []).filter((c) => !c.place).map((c) => ({ name: c.name })),
  ].map((r) => ({ ...r, short: shortName(r.name), kind: kindOf(r.name) }))), [places, file]);
  const rows = useMemo(() => letters.flatMap(([, rs]) => rs), [letters]);
  const found = useMemo(() => (q.trim() ? findClubs(rows, q) : null), [rows, q]), listed = found && !found.asked ? found.hits : null;
  if (open) {
    const mine = rows.filter((r) => r.kind === open);
    return (
      <VStack gap={4} ref={top}>
        <VStack data-peek><Header title={open === "all" ? "All clubs" : `${LOOK[open].label} clubs`} sub={open === "all" ? "Interests guessed from names" : `${mine.length}, guessed from their names`} share={cardQuery({ card: "list", id: "clubs", kind: open })} back={() => setOpen()} onClose={onClose} /></VStack>
        {open === "all" ? letters.map(([letter, rs], i) => <Rows key={letter} title={letter} rows={rs} peek={i ? undefined : 3} />) : <Rows rows={mine} peek={4} plain />}
      </VStack>
    );
  }
  return (
    <VStack gap={4} ref={top}>
      <VStack gap={2} data-peek>
        <Header title="Student clubs" share={cardQuery({ card: "list", id: "clubs", q: q.trim() })} onClose={onClose}
          more={[!routed && !!places.length && { label: "Show rooms on map", icon: MapPinned, onClick: () => (actions.dropPlace(), actions.showAll(CLUB)) }]} />
        <TextInput size={size} width="100%" label="Search the clubs" isLabelHidden type="search" startIcon="search" hasClear placeholder="Name or subject" value={q} onChange={(q) => onAt(q)} />
      </VStack>
      {listed ? !!listed.length && <Rows rows={listed} peek={3} /> : !!rows.length && (
        <>
          <Grid columns={4} gap={1}>
            {(Object.keys(LOOK) as Kind[]).map((k) => <Button key={k} variant="ghost" label={LOOK[k].label} className="ui-topic" icon={<Disc icon={LOOK[k].icon} hue={LOOK[k].hue} size="lg" />} onClick={() => setOpen(k)} />)}
          </Grid>
          {!!places.length && <Rows title="With a room" rows={rows.filter((r) => r.place)} peek={1} />}
          <Button size={size} label="All clubs, A to Z" onClick={() => setOpen("all")} />
        </>
      )}
      {file !== undefined && !(listed ?? rows).length && <Text color="secondary" data-peek="open">{rows.length ? `No club here is called “${q.trim()}”.` : "Could not load the clubs."}</Text>}
      {file && (
        <VStack gap={1}>
          <Text type="supporting">What each does: <Link href={SU_LIST} isExternalLink>Students' Union list</Link></Text>
          <Sources list={[{ what: "Clubs seen in the last year, there or at a club event", kind: "fact", source: "Clubs Week", url: file.page, date: readOn(file.read) },
            { what: "What a club is about", kind: "guess", source: "The clubs' names", url: file.page, date: readOn(file.read) }]} />
        </VStack>
      )}
    </VStack>
  );
}
