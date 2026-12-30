// The Recent rows over the topics of the empty search field: the last few things done, all of them on demand. A tap does one again.
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { BookOpen, CalendarDays, List as ListIcon, MapPin, MapPinned, Medal, Route, ScrollText, UserRound, type LucideIcon } from "lucide-react";
import { useMemo, useState } from "react";
import type { CardLink } from "../../../camera/cardLink";
import { SPOT } from "../../../camera/placeText";
import { HitItem } from "../../../map/places/cards/SpotItem";
import { Disc, type Hue } from "../../card/Disc";
import { actions, type Hit } from "../../store";
import { clearRecent, findRecent, readRecent, recentId, type CardSeen, type Pinned, type RouteDone } from "./recent";

/** Rows before Show all. */
const FEW = 3;
const CARDS: Record<CardLink["card"], [LucideIcon, Hue]> = {
  course: [BookOpen, "blue"], degree: [ScrollText, "blue"], award: [Medal, "pink"], event: [CalendarDays, "pink"], person: [UserRound, "teal"], list: [ListIcon, "gray"],
};
const plain = (text: string) => text.replace(SPOT, "");

/** What a row that is no place says. */
function look(r: RouteDone | Pinned | CardSeen): { label: string; sub?: string; icon: LucideIcon; hue: Hue } {
  if ("find" in r) return { label: r.find, sub: "Places on the map", icon: MapPinned, hue: "purple" };
  if ("card" in r) { const [icon, hue] = CARDS[r.card.card]; return { label: r.name, sub: r.sub, icon, hue }; }
  const { from, to, loop } = r.route, start = from ? plain(from) : "your location", via = (loop ? to : to.slice(0, -1)).map(plain).join(", ");
  return { label: loop ? `Round trip from ${start}` : `To ${plain(to.at(-1)!)}`, sub: loop ? `Through ${via}` : `From ${start}${via && ` through ${via}`}`, icon: Route, hue: "blue" };
}

/** ready: search has every place, so one it does not find is gone. */
export function RecentList({ ready, onPlace, onAgain }: { ready: boolean; onPlace: (h: Hit) => void; onAgain: (r: RouteDone | Pinned | CardSeen) => void }) {
  // as the field was opened: a row coming in later would push the topics from under a finger
  const [all, setAll] = useState(() => readRecent()), [open, setOpen] = useState(false);
  const rows = useMemo(() => {
    const out: { r: (typeof all)[number]; hit?: Hit }[] = [];
    for (const r of all) {
      if (!open && out.length === FEW) break;
      const hit = "key" in r ? findRecent(r, actions.search) : undefined;
      if (hit || !("key" in r) || !ready) out.push({ r, hit });
    }
    return out;
  }, [all, open, ready]);
  if (!rows.length) return null;
  return (
    <List density="compact" header={
      <HStack vAlign="center" className="ui-recent">
        <StackItem size="fill"><Text type="supporting" color="secondary">Recent</Text></StackItem>
        {all.length > FEW && <Button size="sm" variant="ghost" label={open ? "Show less" : "Show all"} onClick={() => setOpen(!open)} />}
      </HStack>}>
      {rows.map(({ r, hit }) => {
        if (hit) return <HitItem key={recentId(r)} h={hit} onPick={() => onPlace(hit)} />;
        // its details are still loading
        if ("key" in r) return <ListItem key={recentId(r)} label={r.name} description="Loading…" startContent={<Disc icon={MapPin} />} isDisabled />;
        const { label, sub, icon, hue } = look(r);
        return <ListItem key={recentId(r)} label={label} description={<Text type="supporting" color="secondary" maxLines={1}>{sub}</Text>} startContent={<Disc icon={icon} hue={hue} />} isDisabled={"route" in r && !ready} onClick={() => onAgain(r)} />;
      })}
      {open && <ListItem label={<Text color="secondary">Clear recent</Text>} onClick={() => (clearRecent(), setAll([]))} />}
    </List>
  );
}
