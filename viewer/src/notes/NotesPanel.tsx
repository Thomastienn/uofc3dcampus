// The latest note of each place, opened from search: a row opens the place's card at its notes.
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { MapPin, StickyNote } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { cardQuery } from "../camera/cardLink";
import { Taps } from "../ui/card/Taps";
import { Header } from "../ui/Header";
import { isSpot, spotName } from "../ui/store";
import { find, type Where } from "./find";
import { notes } from "./live";
import { month } from "./text";

const ROWS = 30;
/** The phone's sheet opens down to this row, so the map shows above it. */
const PEEK = 2;

export function NotesPanel({ allFound, onClose }: { allFound: boolean; onClose: () => void }) {
  const n = useSyncExternalStore(notes.subscribe, notes.get), [where, setWhere] = useState<Map<string, Where> | null>(null);
  useEffect(() => void notes.load(), []);
  const all = n.latest ?? [];
  useEffect(() => {
    let on = true;
    if (n.latest && allFound) void find(all.map((x) => x.place), ROWS).then((w) => on && setWhere(w));
    return () => void (on = false);
  }, [n.latest, allFound]);
  const listed = where && all.filter((x) => where.has(x.place));
  return (
    <VStack gap={3}>
      <Header title="Notes" sub={listed ? (listed.length ? undefined : "None yet") : n.failed ? "Could not load them" : "Loading…"} share={cardQuery({ card: "list", id: "notes" })} onClose={onClose} />
      {!!listed?.length && (
        <List density="compact" edge="flush" hasDividers>
          {listed.map((x, i) => {
            const w = where!.get(x.place)!;
            return (
              <ListItem key={x.place} data-peek={i === Math.min(PEEK, listed.length - 1) ? "open" : undefined} label={<Text>{x.text}</Text>}
                description={`${isSpot(w) ? spotName(w) : w.name} · ${month(x.day)}${x.count > 1 ? ` · ${x.count} notes` : ""}`} onClick={() => notes.open(w)} />
            );
          })}
        </List>
      )}
      <HStack gap={2} vAlign="center" wrap="wrap" data-peek={listed?.length ? undefined : "open"}>
        <Text color="secondary">To leave one:</Text>
        <Taps of={[[MapPin, "Any place"], [StickyNote, "Notes"]]} />
      </HStack>
    </VStack>
  );
}
