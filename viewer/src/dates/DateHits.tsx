// The university's dates as rows of the search list (list.ts findDates): a tap opens the Dates panel at that kind.
import { ListItem } from "@astryxdesign/core/List";
import { CalendarClock } from "lucide-react";
import { useMemo } from "react";
import type { AcademicDates } from "../campus/facts/hours/academic";
import { campusIso } from "../campus/facts/hours/hours";
import { sceneDate } from "../life/clock";
import { Disc } from "../ui/card/Disc";
import { dateRows, findDates, leftText, whenText, type Kind } from "./list";

export function useDateHits(q: string, dates: AcademicDates | null) {
  const rows = useMemo(() => (dates ? dateRows(dates) : []), [dates]), today = campusIso(sceneDate(location.search)).slice(0, 10);
  return useMemo(() => ({ ...findDates(rows, q, today), today }), [rows, q, today]);
}

export function DateHits({ hits, asked, more, today, onDates }: ReturnType<typeof useDateHits> & { onDates: (k: Kind | null) => void }) {
  return (
    <>
      {hits.map((r, i) => (
        <ListItem key={i} label={r.text} description={[whenText(r), leftText(r, today), r.term].filter(Boolean).join(" · ")}
          startContent={<Disc icon={CalendarClock} hue="red" />} onClick={() => onDates(r.kind)} />
      ))}
      {(asked || more) && <ListItem label="All university dates" startContent={<Disc icon={CalendarClock} hue="red" />} onClick={() => onDates(null)} />}
    </>
  );
}
