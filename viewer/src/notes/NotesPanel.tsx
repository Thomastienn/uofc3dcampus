// The latest note of each place, opened from search: a row opens the place's card at its notes.
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { StickyNote } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Disc } from "../ui/card/Disc";
import { Header } from "../ui/Header";
import { isSpot, spotName } from "../ui/store";
import { find, type Where } from "./find";
import { notes } from "./live";
import { latest, month } from "./text";

const ROWS = 30;
/** The phone's sheet opens down to this row, so the map shows above it. */
const PEEK = 2;

export function NotesPanel({ allFound, onClose }: { allFound: boolean; onClose: () => void }) {
  const n = useSyncExternalStore(notes.subscribe, notes.get), [where, setWhere] = useState<Map<string, Where> | null>(null);
  useEffect(() => void notes.load(), []);
  const all = latest(n.notes ?? []);
  useEffect(() => {
    let on = true;
    if (n.notes && allFound) void find(all.map((x) => x.place), ROWS).then((w) => on && setWhere(w));
    return () => void (on = false);
  }, [n.notes, allFound]);
  const listed = where && all.filter((x) => where.has(x.place));
  return (
    <VStack gap={3}>
      <Header title="Notes" sub="What people left around campus" onClose={onClose} />
      {!listed ? <Text color="secondary" data-peek="open">{n.failed ? "Could not load the notes." : "Loading…"}</Text>
        : listed.length ? (
          <List density="compact" edge="flush">
            {listed.map((x, i) => {
              const w = where.get(x.place)!;
              return (
                <ListItem key={x.place} data-peek={i === Math.min(PEEK, listed.length - 1) ? "open" : undefined} label={`“${x.text}”`} startContent={<Disc icon={StickyNote} hue="orange" />}
                  description={`${isSpot(w) ? spotName(w) : w.name} · ${month(x.day)}${x.count > 1 ? ` · ${x.count} notes` : ""}`} onClick={() => notes.open(w)} />
              );
            })}
          </List>
        ) : <Text color="secondary" data-peek="open">Nobody has left one yet.</Text>}
      <Text type="supporting">To leave one, open any building or place.</Text>
    </VStack>
  );
}
