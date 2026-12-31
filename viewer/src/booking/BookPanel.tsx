// Every room and space to book, the library's and engineering's (bookable.ts), opened by the Book a room topic or from search: a tap opens the room's card, or the library's page.
import { List } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { useEffect, useState } from "react";
import { cardQuery } from "../camera/cardLink";
import { Header, size } from "../ui/Header";
import { ui } from "../ui/store";
import { listItems, loadBookable, type Bookable } from "./bookable";
import { BookHits } from "./BookHits";

export function BookPanel({ find: q, onFind, onClose }: { /** what the field holds */ find: string; onFind: (q: string) => void; onClose: () => void }) {
  const [d, setD] = useState<Bookable | null>();
  useEffect(() => void loadBookable().then(setD), []);
  const found = d ? listItems(d, q, (id) => ui.get().buildings.find((b) => b.id === id)?.name ?? "") : [];
  return (
    <VStack gap={4}>
      <VStack gap={3} data-peek>
        <Header title="Book a room" sub={d ? `${found.length} of ${d.items.length} rooms and spaces` : d === null ? "Could not load the rooms. Check your connection." : "Loading…"} share={cardQuery({ card: "list", id: "book", q: q.trim() })} onClose={onClose} />
        <TextInput size={size} width="100%" label="Search the rooms to book" isLabelHidden type="search" startIcon="search" hasClear placeholder="Name, building or “room for 6”" value={q} onChange={onFind} />
      </VStack>
      <List density="balanced" edge="flush"><BookHits hits={found} peek={Math.min(2, found.length - 1)} /></List>
      {d && !found.length && <Text color="secondary" data-peek="open">{`Nothing to book matches “${q.trim()}”.`}</Text>}
    </VStack>
  );
}
