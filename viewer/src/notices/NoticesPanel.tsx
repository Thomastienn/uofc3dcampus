// The university's notices (list.ts), opened from More under the search field or by asking for them in search: what is in force or
// ahead, each with its days, its page and the day that was read. Emergency alerts are only linked to, as a late copy is worse than none.
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Megaphone } from "lucide-react";
import { useEffect, useState } from "react";
import { loadNotices } from "../campus/facts/facts";
import { campusIso } from "../campus/facts/hours/hours";
import { readOn } from "../campus/facts/sources";
import { sceneDate } from "../life/clock";
import { Disc } from "../ui/card/Disc";
import { Header } from "../ui/Header";
import { ui, type Spot } from "../ui/store";
import { aheadText, listed, noticeWhen, type Listed } from "./list";

const ALERTS = "https://www.ucalgary.ca/risk/emergency-management/emergency-notifications/active-incidents";
export const noticeDay = () => campusIso(sceneDate(location.search)).slice(0, 10);

const Notice = ({ n, today, peek }: { n: Listed; today: string; peek?: boolean }) => (
  <ListItem data-peek={peek ? "open" : undefined} align="start" startContent={<Disc icon={Megaphone} hue="orange" />} label={
    <VStack gap={1}>
      <VStack gap={0}>
        <Text weight="semibold">{n.title}</Text>
        <Text color="secondary" hasTabularNumbers>{[noticeWhen(n), aheadText(n, today)].filter(Boolean).join(" · ")}</Text>
      </VStack>
      <Text>{n.text}</Text>
      <Text type="supporting"><Link href={n.page} isExternalLink>{n.source}</Link>{` · ${readOn(n.read)}`}</Text>
    </VStack>
  } />
);

/** The notices about one place, on its card. */
export function PlaceNotices({ place }: { place: Spot }) {
  const today = noticeDay(), mine = "kind" in place && place.placeId ? listed(ui.get().notices, today, place.placeId) : [];
  return mine.length ? <List density="balanced" edge="flush">{mine.map((n, i) => <Notice key={i} n={n} today={today} />)}</List> : null;
}

export function NoticesPanel({ onClose }: { onClose: () => void }) {
  const [file, setFile] = useState(ui.get().notices), [failed, setFailed] = useState(false), today = noticeDay(), rows = listed(file, today);
  useEffect(() => void loadNotices().then((f) => (setFile(f), setFailed(!f))), []);
  return (
    <VStack gap={4}>
      <VStack gap={2} data-peek="open">
        <Header title="Notices" onClose={onClose} />
        <Text>Emergency alerts are not shown here. Check <Link href={ALERTS} isExternalLink>the university’s alerts page</Link>.</Text>
        {!rows.length && <Text color="secondary">{failed ? "Could not load the notices." : !file ? "Loading…" : "We know of no notice for today or later. Something may still be closed."}</Text>}
      </VStack>
      {!!rows.length && <List density="balanced" edge="flush">{rows.map((n, i) => <Notice key={i} n={n} today={today} peek={!i} />)}</List>}
    </VStack>
  );
}
