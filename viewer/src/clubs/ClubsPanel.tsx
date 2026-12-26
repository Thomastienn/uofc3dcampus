// The student clubs (list.ts), opened from More under the search field or by a club's row in search: those with a room first, each a
// place on the map, then all the others by name. A tap on one of those opens the Students' Union's page of it, which has what it does.
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { ExternalLink, MapPinned } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { readOn } from "../campus/facts/sources";
import { SpotItem } from "../map/places/cards/SpotItem";
import { loadPlaces, placeRef } from "../map/places/places";
import { noticeDay } from "../notices/NoticesPanel";
import { notePlaces } from "../route/start/recent";
import { Header, size } from "../ui/Header";
import { CLUB } from "../ui/search/topics";
import { actions, type PoiRef } from "../ui/store";
import { current, findClubs, loadClubs, monthText, SU_LIST, type ClubsFile } from "./list";

/** find: what the field starts with; routed: a route is on, whose panel would cover the pins' list. */
export function ClubsPanel({ find, routed, onClose }: { find: string; routed: boolean; onClose: () => void }) {
  const [file, setFile] = useState<ClubsFile | null>(), [places, setPlaces] = useState<PoiRef[]>([]), [q, setQ] = useState(find);
  useEffect(() => {
    void loadClubs().then(setFile);
    loadPlaces().then((p) => setPlaces(p.places.filter((x) => x.kind === CLUB).map(placeRef)), (e) => console.warn("no club rooms", e));
  }, []);
  const clubs = useMemo(() => (file ? current(file, noticeDay()) : []), [file]);
  const [rooms, others] = useMemo(() => {
    const named = <T extends { name: string }>(xs: T[]) => { const { hits, asked } = findClubs(xs, q); return !q.trim() || asked ? xs : hits; };
    return [named(places), named(clubs.filter((c) => !c.place))];
  }, [places, clubs, q]);
  return (
    <VStack gap={4}>
      <VStack gap={2} data-peek>
        <Header title="Student clubs" sub={clubs.length ? `${clubs.length} seen in the last year` : undefined} onClose={onClose} />
        <TextInput size={size} width="100%" label="Search the clubs" isLabelHidden type="search" startIcon="search" hasClear placeholder="Name or subject" value={q} onChange={setQ} />
      </VStack>
      {!!rooms.length && (
        <VStack gap={2} data-peek="open">
          <List density="compact" header={<Heading level={3}>With a room</Heading>}>
            {rooms.map((r) => <SpotItem key={r.placeId ?? r.name} r={r} onPick={() => (notePlaces([r]), actions.pickRoom(r))} />)}
          </List>
          {!routed && !q.trim() && <Button size={size} label="Show all on map" icon={<MapPinned size={18} />} onClick={() => (actions.clearPlace(), actions.showAll(CLUB))} />}
        </VStack>
      )}
      {!!others.length && (
        <List density="compact" header={<Heading level={3}>No room listed</Heading>} data-peek={rooms.length ? undefined : "open"}>
          {others.map((c) => (
            <ListItem key={c.name} label={<Text>{c.name}</Text>} description={c.seen < file!.week ? `Last seen ${monthText(c.seen)}` : undefined}
              endContent={<ExternalLink size={16} aria-hidden />} href={`${SU_LIST}?query=${encodeURIComponent(c.name)}`} target="_blank" />
          ))}
        </List>
      )}
      {file !== undefined && !rooms.length && !others.length && <Text color="secondary" data-peek="open">{file ? `No club here is called “${q.trim()}”.` : "Could not load the clubs."}</Text>}
      <Text type="supporting">
        {file && <>From <Link href={file.page} isExternalLink>Clubs Week</Link>{`, ${monthText(file.week)}, and club events · ${readOn(file.read)}. `}</>}
        What each does: <Link href={SU_LIST} isExternalLink>the Students' Union's list</Link>.
      </Text>
    </VStack>
  );
}
