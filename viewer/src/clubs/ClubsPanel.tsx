// The student clubs (list.ts), opened from More under the search field or by a club's row in search: those with a room, or all by name. A row
// says only which club and which room; a tap opens the room's card, or else the Students' Union's page, which has what the club does.
import { Heading } from "@astryxdesign/core/Heading";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { ExternalLink, MapPinned } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { readOn } from "../campus/facts/sources";
import { loadPlaces, placeRef } from "../map/places/places";
import { noticeDay } from "../notices/NoticesPanel";
import { notePlaces } from "../route/start/recent";
import { Header, size } from "../ui/Header";
import { CLUB } from "../ui/search/topics";
import { actions, type PoiRef } from "../ui/store";
import { byLetter, current, findClubs, loadClubs, roomText, shortName, SU_LIST, type ClubsFile } from "./list";

interface Row { name: string; short: string; place?: PoiRef }
/** The sheet opens down to this row, so the map shows above it. */
const PEEK = 4;

const Rows = ({ rows, letter, peek }: { rows: Row[]; letter?: string; peek?: boolean }) => (
  <List density="compact" className="ui-lines" header={letter && <Heading level={3}>{letter}</Heading>}>
    {rows.map(({ name, short, place }, i) => {
      const row = { label: <Text maxLines={2}>{short}</Text>, "data-peek": peek && i === Math.min(PEEK, rows.length - 1) ? "open" : undefined };
      return place
        ? <ListItem key={name} {...row} endContent={<Text color="secondary" hasTabularNumbers>{roomText(place)}</Text>}
            onClick={() => (notePlaces([place]), actions.pickRoom(place))} />
        : <ListItem key={name} {...row} endContent={<ExternalLink size={16} color="var(--color-icon-secondary)" aria-label="Opens the Students' Union's page" />}
            href={`${SU_LIST}?query=${encodeURIComponent(name)}`} target="_blank" />;
    })}
  </List>
);

/** find: what the field starts with; routed: a route is on, whose panel would cover the pins' list. */
export function ClubsPanel({ find, routed, onClose }: { find: string; routed: boolean; onClose: () => void }) {
  const [file, setFile] = useState<ClubsFile | null>(), [places, setPlaces] = useState<PoiRef[]>([]), [q, setQ] = useState(find), [tab, setTab] = useState("rooms");
  useEffect(() => {
    void loadClubs().then(setFile);
    loadPlaces().then((p) => setPlaces(p.places.filter((x) => x.kind === CLUB).map(placeRef)), (e) => console.warn("no club rooms", e));
  }, []);
  const rows = useMemo<Row[]>(() => [
    ...places.map((place) => ({ name: place.name, place })),
    ...(file ? current(file, noticeDay()) : []).filter((c) => !c.place).map((c) => ({ name: c.name })),
  ].map((r) => ({ ...r, short: shortName(r.name) })), [places, file]);
  const found = useMemo(() => (q.trim() ? findClubs(rows, q) : null), [rows, q]);
  const letters = useMemo(() => byLetter(rows), [rows]), rooms = useMemo(() => letters.flatMap(([, rs]) => rs.filter((r) => r.place)), [letters]);
  const listed = found && !found.asked ? found.hits : tab === "rooms" ? rooms : null;
  return (
    <VStack gap={3}>
      <VStack gap={2} data-peek>
        <Header title="Student clubs" onClose={onClose}
          action={!routed && !!places.length && <IconButton size={size} label="Show rooms on map" tooltip="Show rooms on map" icon={<MapPinned size={18} />} variant="ghost" onClick={() => (actions.clearPlace(), actions.showAll(CLUB))} />} />
        <TextInput size={size} width="100%" label="Search the clubs" isLabelHidden type="search" startIcon="search" hasClear placeholder="Name or subject" value={q} onChange={setQ} />
        {(!found || found.asked) && (
          <SegmentedControl size={size} label="Which clubs" layout="fill" value={tab} onChange={setTab}>
            <SegmentedControlItem value="rooms" label="With a room" />
            <SegmentedControlItem value="all" label="All, A to Z" />
          </SegmentedControl>
        )}
      </VStack>
      {listed ? !!listed.length && <Rows rows={listed} peek /> : letters.map(([letter, rs], i) => <Rows key={letter} letter={letter} rows={rs} peek={!i} />)}
      {file !== undefined && listed && !listed.length && <Text color="secondary" data-peek="open">{rows.length ? `No club here is called “${q.trim()}”.` : "Could not load the clubs."}</Text>}
      {file && (
        <Text type="supporting">
          Seen in the last year at <Link href={file.page} isExternalLink>Clubs Week</Link>{` or a club event, ${readOn(file.read)}. `}
          What each does: <Link href={SU_LIST} isExternalLink>Students' Union list</Link>
        </Text>
      )}
    </VStack>
  );
}
