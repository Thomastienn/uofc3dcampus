// The university's dates (list.ts), opened from the Dates chip under the search field or a date found by search: what is
// still to come by month and day, the nearest months first, one kind at a time if wanted, and a calendar to follow.
import { Button } from "@astryxdesign/core/Button";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { Popover } from "@astryxdesign/core/Popover";
import { Text } from "@astryxdesign/core/Text";
import { ToggleButton, ToggleButtonGroup } from "@astryxdesign/core/ToggleButton";
import { VStack } from "@astryxdesign/core/VStack";
import { CalendarPlus } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { loadAcademic } from "../campus/facts/facts";
import type { AcademicDates } from "../campus/facts/hours/academic";
import { campusIso } from "../campus/facts/hours/hours";
import { Sources } from "../campus/facts/Sources";
import { isOld, LIMIT, readOn } from "../campus/facts/sources";
import { sceneDate } from "../life/clock";
import { Header, size } from "../ui/Header";
import { byDay, byMonth, coming, dateRows, dayText, KINDS, nearText, type DateRow, type Kind } from "./list";

/** Months shown before "Show later dates". */
const MONTHS = 2;

function FollowCalendar({ kind }: { kind: Kind | null }) {
  const feed = `webcal://${location.host}/api/dates.ics${kind ? `?kind=${kind}` : ""}`;
  const label = `Add ${KINDS.find((k) => k.id === kind)?.label.toLowerCase() ?? "dates"} to your calendar`;
  return (
    <Popover label={label} alignment="end" width={248} content={
      <List edge="flush" header={<Text type="supporting">Updates when the university changes a date.</Text>}>
        <ListItem label="Apple or Outlook" href={feed} />
        <ListItem label="Google Calendar" description="On a computer only" href={`https://calendar.google.com/calendar/render?cid=${encodeURIComponent(feed)}`} target="_blank" rel="noopener noreferrer" />
      </List>
    }>
      <IconButton size={size} variant="ghost" label={label} tooltip={label} icon={<CalendarPlus size={18} />} />
    </Popover>
  );
}

/** A day's dates, its date once at their left. */
function Day({ day, rows, today }: { day: string | null; rows: DateRow[]; today: string }) {
  const near = day && day !== "now" && nearText(day, today);
  return (
    <ListItem align="start"
      startContent={day && (
        <VStack gap={0} hAlign="center" width={36}>
          <Text weight="semibold" hasTabularNumbers>{day === "now" ? "Now" : Number(day.slice(8))}</Text>
          {day !== "now" && <Text type="supporting">{dayText(day).slice(0, 3)}</Text>}
        </VStack>
      )}
      label={
        <VStack gap={3}>
          {rows.map((r, i) => {
            const more = !r.from ? [r.term, r.printed].filter(Boolean).join(" · ") : r.to && `Until ${dayText(r.to)}`;
            return <VStack key={i} gap={0}><Text>{r.text}</Text>{more && <Text type="supporting">{more}</Text>}</VStack>;
          })}
        </VStack>
      }
      endContent={near && <Text type="supporting" hasTabularNumbers>{near}</Text>} />
  );
}

/** kind: the one shown, null for all; held by App, so a search can open the panel at one. */
export function DatesPanel({ kind, onKind, onClose }: { kind: Kind | null; onKind: (k: Kind | null) => void; onClose: () => void }) {
  const [dates, setDates] = useState<AcademicDates | "failed" | null>(null), [all, setAll] = useState(false);
  useEffect(() => void loadAcademic().then((d) => setDates(d ?? "failed")), []);
  const today = campusIso(sceneDate(location.search)).slice(0, 10);
  const left = useMemo(() => (dates && dates !== "failed" ? coming(dateRows(dates), today) : []), [dates, today]);
  if (!dates || dates === "failed")
    return <Header title="University dates" sub={dates ? "Could not load the dates. Check your connection." : "Loading…"} onClose={onClose} />;

  const months = byMonth(left.filter((r) => !kind || r.kind === kind), today), shown = all || kind ? months : months.slice(0, MONTHS);
  return (
    <VStack gap={5}>
      <Header title="University dates" sub={isOld(dates.fetched, LIMIT.dates) ? `${readOn(dates.fetched).replace("read", "Checked")}. Some may have changed since.` : undefined}
        action={<FollowCalendar kind={kind} />} onClose={onClose} />
      <HStack className="ui-kinds">
        <ToggleButtonGroup size={size} label="Kind of date" value={kind} onChange={(v) => onKind(v as Kind | null)}>
          {KINDS.filter((k) => left.some((r) => r.kind === k.id)).map((k) => <ToggleButton key={k.id} value={k.id} label={k.label}>{k.label}</ToggleButton>)}
        </ToggleButtonGroup>
      </HStack>
      {!months.length && <Text color="secondary">None still to come on the Registrar’s page.</Text>}
      {shown.map(([month, rows]) => (
        <List key={month} density="balanced" edge="flush" header={<Heading level={3}>{month}</Heading>}>
          {byDay(rows, today).map(([day, rs]) => <Day key={day} day={day} rows={rs} today={today} />)}
        </List>
      ))}
      {shown.length < months.length && <Button size={size} label="Show later dates" onClick={() => setAll(true)} />}
      <VStack gap={1}>
        {shown.length === months.length && <Text type="supporting">{`Posted up to ${readOn(dates.covers[1]).replace("read ", "")} so far.`}</Text>}
        <Text type="supporting">Law, medicine and veterinary medicine <Link href="https://calendar.ucalgary.ca/acadsched" isExternalLink>may differ</Link>.</Text>
        <Sources list={[{ what: "All dates", kind: "fact", source: dates.credits[0].source, url: dates.source, date: readOn(dates.fetched) }]} />
      </VStack>
    </VStack>
  );
}
