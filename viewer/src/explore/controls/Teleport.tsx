import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { Building2, Camera, DoorOpen, MapPin, Search } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import { size } from "../../ui/Header";
import { rooms, type Explorer } from "../explore";
import type { Interior } from "../rooms/visit";
import type { Hit } from "../../ui/store";

/** Use the map's fuzzy search, but omit its distances (measured from the map selection or GPS, not the camera). */
function result(h: Hit) {
  if ("b" in h) return { label: `${h.b} ${h.room}`, sub: `Floor ${h.level} · ${h.bName}`, Icon: DoorOpen };
  if ("id" in h) return { label: h.name, sub: h.id, Icon: Building2 };
  return { label: h.name, sub: h.sub.split(" · ")[0], Icon: MapPin };
}

export function Teleport({ game, close }: { game: Explorer; close(): void }) {
  const [query, setQuery] = useState("");
  const q = useDeferredValue(query);
  const hits = useMemo(() => game.search(q), [q, game.search]);
  const go = (h: Hit) => { close(); game.teleport(h); };
  return <VStack gap={3}>
    <TextInput type="search" size={size} label="Teleport to a destination" isLabelHidden hasAutoFocus hasClear
      placeholder="Building, room or place" startIcon={<Search size={18} />} value={query} onChange={setQuery}
      onEnter={() => {
        const hit = q === query ? hits[0] : game.search(query)[0];
        if (hit) go(hit);
      }} />
    <VStack key={q} className="teleport-list" isScrollable gap={2}>
      {!q.trim() && <>
        <HStack vAlign="center" gap={2}>
          <Camera size={16} />
          <Text weight="semibold">Shortcuts</Text>
        </HStack>
        <HStack gap={1} wrap="wrap">
          {(Object.keys(rooms) as Interior[]).map((code) =>
            <Button key={code} label={{ TFDL: "Library", MSC: "Mac Hall", TI: "Taylor Institute" }[code]}
              size={size} tooltip={rooms[code]} onClick={() => { close(); game.enter(code); }} />)}
          <Button label="Engineering" size={size} tooltip="Engineering atrium, ENG 122" onClick={() => { close(); game.atrium(); }} />
        </HStack>
        <Text weight="semibold">Main campus buildings</Text>
      </>}
      {!hits.length && q === query && <Text color="secondary">No main campus results. Try a code like MS 211.</Text>}
      <List density="balanced" edge="flush">
        {hits.map((h, i) => {
          const { label, sub, Icon } = result(h);
          return <ListItem key={i} label={label} description={sub} startContent={<Icon size={18} />} onClick={() => go(h)} />;
        })}
      </List>
    </VStack>
  </VStack>;
}
