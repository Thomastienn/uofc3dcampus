// The university's notices (list.ts), opened from More under the search field or by asking for them in search: what is in force or
// ahead, each with its days, its page and the day that was read. Emergency alerts are only linked to, as a late copy is worse than none.
import { Collapsible, CollapsibleGroup } from "@astryxdesign/core/Collapsible";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { ExternalLink, Megaphone, Siren } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { cardQuery } from "../camera/cardLink";
import { loadNotices } from "../campus/facts/facts";
import { campusIso } from "../campus/facts/hours/hours";
import { readOn } from "../campus/facts/sources";
import { sceneDate } from "../life/clock";
import { HUES, ICONS } from "../map/places/cards/SpotItem";
import { closedPlaces } from "../map/places/closedAreas";
import { Disc } from "../ui/card/Disc";
import { Fold } from "../ui/card/Fold";
import { Header } from "../ui/Header";
import { actions, ui, type Spot } from "../ui/store";
import { listed, noticeSay, noticeWhen, type Listed } from "./list";

const ALERTS = "https://www.ucalgary.ca/risk/emergency-management/emergency-notifications/active-incidents";
export const noticeDay = () => campusIso(sceneDate(location.search)).slice(0, 10);

/** A row each: what it is and until when; a tap opens the page's own words. onPlace: among a place's other sections, whose icons tell a notice from them. */
function Rows({ rows, today, onPlace }: { rows: Listed[]; today: string; onPlace?: boolean }) {
  return (
    <CollapsibleGroup hasDividers density="balanced">
      {rows.map((n) => {
        const { title, text } = noticeSay(n), when = noticeWhen(n, today), id = n.page + n.title;
        const words = (
          <VStack gap={1}>
            {text.split("\n").map((line, i) => <Text key={i}>{line}</Text>)}
            <Text type="supporting"><Link href={n.page} isExternalLink>{n.source}</Link>{` · ${readOn(n.read)}`}</Text>
          </VStack>
        );
        return onPlace ? <Fold key={id} value={id} icon={Megaphone} title={title} hint={when}>{words}</Fold> : (
          <Collapsible key={id} value={id} trigger={
            <HStack gap={2} justify="between" wrap="wrap" className="ui-fold ui-fold-line"><Text weight="medium">{title}</Text><Text color="secondary" hasTabularNumbers>{when}</Text></HStack>
          }>{words}</Collapsible>
        );
      })}
    </CollapsibleGroup>
  );
}

/** The notices about one place, on its card. */
export function PlaceNotices({ place }: { place: Spot }) {
  const today = noticeDay(), mine = "kind" in place && place.placeId ? listed(ui.get().notices, today, place.placeId) : [];
  return mine.length ? <Rows rows={mine} today={today} onPlace /> : null;
}

export function NoticesPanel({ onClose }: { onClose: () => void }) {
  const [file, setFile] = useState(ui.get().notices), [failed, setFailed] = useState(false), today = noticeDay(), rows = listed(file, today);
  const shut = useSyncExternalStore(ui.subscribe, () => ui.get().allFound) ? closedPlaces() : []; // read once their file is in
  useEffect(() => void loadNotices().then((f) => (setFile(f), setFailed(!f))), []);
  return (
    <VStack gap={4}>
      <VStack gap={2} data-peek={rows.length ? "open" : undefined}>
        <Header title="Notices" sub={rows.length ? undefined : failed ? "Could not load the notices." : !file ? "Loading…" : shut.length ? `${shut.length === 1 ? "1 area" : `${shut.length} areas`} closed, no other notice found` : "None found. Something may still be closed."} share={cardQuery({ card: "list", id: "notices" })} onClose={onClose} />
        {!!rows.length && <Rows rows={rows} today={today} />}
      </VStack>
      <List density="balanced" edge="flush" data-peek={rows.length ? undefined : "open"}>
        {shut.map((r) => <ListItem key={`${r.x},${r.z}`} label={r.name} startContent={<Disc icon={ICONS.closed} hue={HUES.closed} />} onClick={() => actions.pickRoom(r)} />)}
        <ListItem href={ALERTS} target="_blank" rel="noopener noreferrer" label="Emergency alerts" description="Not listed here" startContent={<Disc icon={Siren} hue="red" />} endContent={<ExternalLink size={16} aria-hidden />} />
      </List>
    </VStack>
  );
}
