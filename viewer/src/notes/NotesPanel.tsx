// The latest that people left all over campus, notes and moments, opened from the Notes button: a row per place, which opens its card.
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Heart, StickyNote } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { find, type Where } from "../moments/find";
import { moments } from "../moments/live";
import { Disc } from "../ui/card/Disc";
import { Header } from "../ui/Header";
import { actions, isSpot, spotName } from "../ui/store";
import { notes } from "./live";
import { left, month } from "./text";

const ROWS = 30;
/** The phone's sheet opens down to this row, so the map shows above it. */
const PEEK = 2;

export function NotesPanel({ allFound, onClose }: { allFound: boolean; onClose: () => void }) {
  const n = useSyncExternalStore(notes.subscribe, notes.get), m = useSyncExternalStore(moments.subscribe, moments.get), [where, setWhere] = useState<Map<string, Where> | null>(null);
  useEffect(() => (void notes.load(), void moments.load()), []);
  const all = left(n.notes ?? [], m.rows ?? [], moments.isMine), here = n.notes || m.rows;
  useEffect(() => {
    let on = true;
    if (here && allFound) void find(all.map((x) => x.place), ROWS).then((w) => on && setWhere(w));
    return () => void (on = false);
  }, [n.notes, m.rows, allFound]);
  const listed = where && all.filter((x) => where.has(x.place));
  return (
    <VStack gap={3}>
      <Header title="Notes" sub="What people left around campus" onClose={onClose} />
      {!listed ? <Text color="secondary" data-peek="open">{n.failed && m.failed ? "Could not load the notes." : "Loading…"}</Text>
        : listed.length ? (
          <List density="compact" edge="flush">
            {listed.map((x, i) => {
              const w = where.get(x.place)!;
              return (
                <ListItem key={x.place} data-peek={i === Math.min(PEEK, listed.length - 1) ? "open" : undefined} label={x.note ? `“${x.text}”` : x.text} startContent={<Disc icon={x.note ? StickyNote : Heart} hue={x.note ? "orange" : "pink"} />}
                  description={`${isSpot(w) ? spotName(w) : w.name} · ${month(x.day)}${x.note && x.n > 1 ? ` · ${x.n} notes` : ""}`} onClick={() => (isSpot(w) ? actions.pickRoom(w) : actions.selectBuilding(w.id))} />
              );
            })}
          </List>
        ) : <Text color="secondary" data-peek="open">Nobody has left one yet.</Text>}
      <Text type="supporting">To leave one, open any building or place.</Text>
    </VStack>
  );
}
