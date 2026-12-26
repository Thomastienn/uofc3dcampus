// The search row that opens the notices (list.ts asksNotices), with the soonest of them.
import { ListItem } from "@astryxdesign/core/List";
import { Megaphone } from "lucide-react";
import { Disc } from "../ui/card/Disc";
import { ui } from "../ui/store";
import { listed, noticeSay, noticeWhen } from "./list";
import { noticeDay } from "./NoticesPanel";

export function NoticeHit({ onNotices }: { onNotices: () => void }) {
  const today = noticeDay(), [next] = listed(ui.get().notices, today);
  return <ListItem label="Notices" description={next ? `${noticeSay(next).title} · ${noticeWhen(next, today)}` : "Closures and announcements"} startContent={<Disc icon={Megaphone} hue="orange" />} onClick={onNotices} />;
}
