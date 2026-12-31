// Every room and space the library lends (bookable.ts), opened by the Book a room topic or from search, by kind and building: a tap on one opens the room's card, or the library's page.
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { useEffect, useRef, useState } from "react";
import { cardQuery } from "../camera/cardLink";
import { GroupRow, toggled } from "../map/places/cards/GroupRow";
import { useTop } from "../ui/card/kept";
import { Guess } from "../ui/card/Guess";
import { Header, size } from "../ui/Header";
import { ui } from "../ui/store";
import { itemGroups, listItems, loadBookable, type Bookable } from "./bookable";
import { BookRow } from "./BookHits";

/** The list as it was left, for who comes back from a room's card: its groups open, and how far down it was (kept.ts); and what it lists, so it is that long at once. */
let left: { opened: ReadonlySet<string> } = { opened: new Set() }, data: Bookable | null = null;

export function BookPanel({ find: q, onFind, onClose }: { /** what the field holds */ find: string; onFind: (q: string) => void; onClose: () => void }) {
  const [d, setD] = useState<Bookable | null | undefined>(data ?? undefined), [its] = useState(left), [opened, setOpened] = useState(its.opened), body = useRef<HTMLDivElement>(null);
  useEffect(() => void loadBookable().then((x) => setD((data = x))), []);
  useTop(body, its);
  const found = d ? listItems(d, q, (id) => ui.get().buildings.find((b) => b.id === id)?.name ?? "") : [], groups = d ? itemGroups(d, found) : [], all = d?.items.length;
  return (
    <VStack gap={2} ref={body}>
      <VStack gap={3} data-peek>
        <Header title="Book a room" sub={d ? `${found.length === all ? all : `${found.length} of ${all}`} rooms and spaces` : d === null ? "Could not load the rooms. Check your connection." : "Loading…"} share={cardQuery({ card: "list", id: "book", q: q.trim() })} onClose={() => ((left = { opened: new Set() }), onClose())} />
        <TextInput size={size} width="100%" label="Search the rooms to book" isLabelHidden type="search" startIcon="search" hasClear placeholder="Name, building or “room for 6”" value={q} onChange={onFind} />
      </VStack>
      <VStack gap={0}>
        {groups.map(({ id, title, items, same, line }, n) => {
          const isGuess = items.every((i) => i.guess), key = q.trim() ? `closed ${id}` : id; // open while something is searched, unless closed by hand
          return <GroupRow key={id} title={title} line={<Text type="supporting" color="secondary">{line}</Text>} data-peek={n === Math.min(2, groups.length - 1) ? "open" : undefined}
            isOpen={opened.has(key) === (key === id)} onOpenChange={(on) => setOpened((its.opened = toggled(opened, key, on === (key === id))))} note={isGuess && <Text type="supporting" color="secondary"><Guess>Location approximate</Guess></Text>}
            rows={() => items.map((i) => { const kind = d!.groups[i.gid]?.name; return <BookRow key={i.eid} i={i} isPlain count={!same} isGuess={!isGuess && !!i.guess} sub={id ? undefined : [kind !== i.name && kind, i.b].filter(Boolean).join(", ")} />; })} />;
        })}
      </VStack>
      {d && !found.length && <Text color="secondary" data-peek="open">{`Nothing to book matches “${q.trim()}”.`}</Text>}
    </VStack>
  );
}
