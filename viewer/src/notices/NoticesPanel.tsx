// The university's notices (list.ts), opened from More under the search field or by asking for them in search: what is in force or
// ahead, each with its days, its page and the day that was read. Emergency alerts are only linked to, as a late copy is worse than none.
import { CollapsibleGroup } from "@astryxdesign/core/Collapsible";
import { Link } from "@astryxdesign/core/Link";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Megaphone } from "lucide-react";
import { useEffect, useState } from "react";
import { cardQuery } from "../camera/cardLink";
import { loadNotices } from "../campus/facts/facts";
import { campusIso } from "../campus/facts/hours/hours";
import { readOn } from "../campus/facts/sources";
import { sceneDate } from "../life/clock";
import { Fold } from "../ui/card/Fold";
import { Header } from "../ui/Header";
import { ui, type Spot } from "../ui/store";
import { listed, noticeSay, noticeWhen, type Listed } from "./list";

const ALERTS = "https://www.ucalgary.ca/risk/emergency-management/emergency-notifications/active-incidents";
export const noticeDay = () => campusIso(sceneDate(location.search)).slice(0, 10);

/** A row each: what it is and until when; a tap opens the page's own words. */
function Rows({ rows, today }: { rows: Listed[]; today: string }) {
  return (
    <CollapsibleGroup hasDividers density="balanced">
      {rows.map((n) => {
        const { title, text } = noticeSay(n);
        return (
          <Fold key={n.page + n.title} value={n.page + n.title} icon={Megaphone} hue="orange" title={title} hint={noticeWhen(n, today)}>
            <VStack gap={1}>
              {text.split("\n").map((line, i) => <Text key={i}>{line}</Text>)}
              <Text type="supporting"><Link href={n.page} isExternalLink>{n.source}</Link>{` · ${readOn(n.read)}`}</Text>
            </VStack>
          </Fold>
        );
      })}
    </CollapsibleGroup>
  );
}

/** The notices about one place, on its card. */
export function PlaceNotices({ place }: { place: Spot }) {
  const today = noticeDay(), mine = "kind" in place && place.placeId ? listed(ui.get().notices, today, place.placeId) : [];
  return mine.length ? <Rows rows={mine} today={today} /> : null;
}

export function NoticesPanel({ onClose }: { onClose: () => void }) {
  const [file, setFile] = useState(ui.get().notices), [failed, setFailed] = useState(false), today = noticeDay(), rows = listed(file, today);
  useEffect(() => void loadNotices().then((f) => (setFile(f), setFailed(!f))), []);
  return (
    <VStack gap={4}>
      <VStack gap={2} data-peek="open">
        <Header title="Notices" share={cardQuery({ card: "list", id: "notices" })} onClose={onClose} />
        {!rows.length && <Text color="secondary">{failed ? "Could not load the notices." : !file ? "Loading…" : "No notices found. Something may still be closed."}</Text>}
        {!!rows.length && <Rows rows={rows} today={today} />}
        <Text type="supporting">Not for emergencies. See <Link href={ALERTS} isExternalLink>emergency alerts</Link>.</Text>
      </VStack>
    </VStack>
  );
}
