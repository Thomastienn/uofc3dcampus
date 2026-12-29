// Every room and space the library lends (bookable.ts), opened by the Book a room topic or from search: a tap opens the room's card, or the library's page.
import { List } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { useEffect, useState } from "react";
import { Header, size } from "../ui/Header";
import { findItems, loadBookable, type Bookable } from "./bookable";
import { BookHits } from "./BookHits";

export function BookPanel({ onClose }: { onClose: () => void }) {
  const [d, setD] = useState<Bookable | null>(), [q, setQ] = useState("");
  useEffect(() => void loadBookable().then(setD), []);
  // with "bookable" a building names every one in it; how many it is for goes without: "room for 8"
  const all = d ? findItems(d, `${q} bookable`) : [], found = d && !all.length ? findItems(d, q) : all;
  return (
    <VStack gap={4}>
      <VStack gap={3} data-peek>
        <Header title="Book a room" sub={d ? `${found.length} of ${d.items.length} rooms and spaces` : d === null ? "Could not load the rooms. Check your connection." : "Loading…"} onClose={onClose} />
        <TextInput size={size} width="100%" label="Search the rooms to book" isLabelHidden type="search" startIcon="search" hasClear placeholder="Name, building or “room for 6”" value={q} onChange={setQ} />
      </VStack>
      <List density="balanced" edge="flush"><BookHits hits={found} onPick={onClose} peek={Math.min(2, found.length - 1)} /></List>
      {d && !found.length && <Text color="secondary" data-peek="open">{`Nothing to book matches “${q.trim()}”.`}</Text>}
    </VStack>
  );
}
