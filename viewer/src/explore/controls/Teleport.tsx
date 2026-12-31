import { Button } from "@astryxdesign/core/Button";
import { Grid } from "@astryxdesign/core/Grid";
import { List } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { BookOpen, Cog, GraduationCap, Search, Utensils, type LucideIcon } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import { cutAway } from "../../map/places/cards/cutAway";
import { HitItem, SpotItem } from "../../map/places/cards/SpotItem";
import { Disc, type Hue } from "../../ui/card/Disc";
import { size } from "../../ui/Header";
import type { Explorer } from "../explore";
import { halls, type Hall } from "../places";
import { hitKey, type Hit } from "../../ui/store";

/** Where each shortcut lands: a place to study, one to eat, and two buildings' atriums, gray as buildings are in search. */
const LOOK: Record<Hall, [LucideIcon, Hue]> = { TFDL: [BookOpen, "purple"], MSC: [Utensils, "orange"], TI: [GraduationCap, "gray"], ENG: [Cog, "gray"] };

/** Search's row, without its distance: that is from the map's selection or GPS, not from the walker (a loop's is its own length).
 *  A room's floor comes first, so a narrow row never cuts it. */
function Row({ h, onPick }: { h: Hit; onPick: () => void }) {
  if ("b" in h) return <SpotItem r={h} sub={[`Floor ${h.level}`, h.bName, h.note && cutAway(h.note).sub].filter(Boolean).join(" · ")} onPick={onPick} />;
  return <HitItem h={"kind" in h && h.kind === "loop" ? h : { ...h, sub: cutAway(h.sub).sub }} onPick={onPick} />;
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
        <Grid columns={4} gap={1} align="start" role="group" aria-label="Shortcuts">
          {(Object.keys(halls) as Hall[]).map((code) =>
            <Button key={code} variant="ghost" className="ui-topic" label={halls[code].name} tooltip={halls[code].hint}
              icon={<Disc icon={LOOK[code][0]} hue={LOOK[code][1]} size="lg" />} onClick={() => { close(); game.hall(code); }} />)}
        </Grid>
        <Text weight="semibold">Main campus buildings</Text>
      </>}
      {!hits.length && q === query && <Text color="secondary">No main campus results. Try a code like MS 211.</Text>}
      <List density="balanced" edge="flush">
        {hits.map((h) => <Row key={hitKey(h)} h={h} onPick={() => go(h)} />)}
      </List>
    </VStack>
  </VStack>;
}
