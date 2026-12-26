// The latest moments all over campus, opened from More under the search field: a row per place, which opens its card.
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Heart } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Disc } from "../ui/card/Disc";
import { Header } from "../ui/Header";
import { actions, isSpot, spotName } from "../ui/store";
import { find, type Where } from "./find";
import { byPlace, say, whenSay } from "./list";
import { moments, today } from "./live";

const ROWS = 30;

export function MomentsPanel({ allFound, onClose }: { allFound: boolean; onClose: () => void }) {
  const { rows, failed } = useSyncExternalStore(moments.subscribe, moments.get), [where, setWhere] = useState<Map<string, Where> | null>(null);
  useEffect(() => void moments.load(), []);
  const latest = rows && byPlace(rows).slice(0, ROWS);
  useEffect(() => {
    let on = true;
    if (rows && allFound) void find(byPlace(rows).slice(0, ROWS).map(([place]) => place)).then((w) => on && setWhere(w));
    return () => void (on = false);
  }, [rows, allFound]);
  const listed = where && latest?.flatMap(([place, rs]) => (where.has(place) ? [{ place, w: where.get(place)!, top: rs[0], day: rs.map((r) => r.day).sort().at(-1)! }] : []));
  return (
    <VStack gap={3} data-peek="open">
      <Header title="Moments" sub="What happened to people on campus" onClose={onClose} />
      {!listed ? <Text color="secondary">{failed ? "Could not load the moments." : "Loading…"}</Text>
        : listed.length ? (
          <List density="compact" edge="flush">
            {listed.map(({ place, w, top, day }) => (
              <ListItem key={place} label={say(top, moments.isMine(place, top.what))} startContent={<Disc icon={Heart} hue="pink" />}
                description={`${isSpot(w) ? spotName(w) : w.name} · ${whenSay(day, today())}`} onClick={() => (isSpot(w) ? actions.pickRoom(w) : actions.selectBuilding(w.id))} />
            ))}
          </List>
        ) : <Text color="secondary">Nobody has left one yet.</Text>}
      <Text type="supporting">To leave one, open a place or building and tap Moments.</Text>
    </VStack>
  );
}
