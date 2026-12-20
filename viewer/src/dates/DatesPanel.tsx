// The university's dates (list.ts), opened from the Dates chip under the search field or a date found by search: what is
// still to come by month, one kind at a time if wanted, and a calendar to follow.
import { Button } from "@astryxdesign/core/Button";
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { ToggleButton } from "@astryxdesign/core/ToggleButton";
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
import { byMonth, coming, dateRows, KINDS, leftText, whenText, type Kind } from "./list";

function FollowCalendar({ kind }: { kind: Kind | null }) {
  const feed = `webcal://${location.host}/api/dates.ics${kind ? `?kind=${kind}` : ""}`, label = KINDS.find((k) => k.id === kind)?.label;
  return (
    <Collapsible defaultIsOpen={false} trigger={<HStack gap={2} vAlign="center"><CalendarPlus size={16} aria-hidden /><Text>Add to your calendar</Text></HStack>}>
      <VStack gap={2} paddingBlock={2}>
        <Text type="supporting">{`Follows ${label ? `the “${label}” dates` : "every date"}. If the university moves one, your calendar app picks it up the next time it checks, often within a day.`}</Text>
        <HStack gap={2} wrap="wrap">
          <Button size={size} label="Apple or Outlook" href={feed} />
          <Button size={size} label="Google Calendar" href={`https://calendar.google.com/calendar/render?cid=${encodeURIComponent(feed)}`} target="_blank" rel="noopener noreferrer" />
        </HStack>
        <Text type="supporting">Google adds calendars only from a computer. They then show on your phone too.</Text>
      </VStack>
    </Collapsible>
  );
}

/** kind: the one shown, null for all; held by App, so a search can open the panel at one. */
export function DatesPanel({ kind, onKind, onClose }: { kind: Kind | null; onKind: (k: Kind | null) => void; onClose: () => void }) {
  const [dates, setDates] = useState<AcademicDates | "failed" | null>(null);
  useEffect(() => void loadAcademic().then((d) => setDates(d ?? "failed")), []);
  const today = campusIso(sceneDate(location.search)).slice(0, 10);
  const left = useMemo(() => (dates && dates !== "failed" ? coming(dateRows(dates), today) : []), [dates, today]);
  if (!dates || dates === "failed")
    return <Header title="University dates" sub={dates ? "Could not load the dates. Check your connection." : "Loading…"} onClose={onClose} />;

  const months = byMonth(left.filter((r) => !kind || r.kind === kind), today);
  const checked = readOn(dates.fetched).replace("read", "Checked");
  return (
    <VStack gap={4}>
      <Header title="University dates" sub={isOld(dates.fetched, LIMIT.dates) ? `${checked}. Some may have changed since.` : checked} onClose={onClose} />
      <HStack gap={1} wrap="wrap" role="group" aria-label="Kind of date">
        {KINDS.filter((k) => left.some((r) => r.kind === k.id)).map((k) => (
          <ToggleButton key={k.id} size={size} elevation="low" label={k.label} isPressed={kind === k.id} onPressedChange={(on) => onKind(on ? k.id : null)}>{k.label}</ToggleButton>
        ))}
      </HStack>
      <FollowCalendar kind={kind} />
      {!months.length && <Text color="secondary">None still to come on the Registrar’s page.</Text>}
      {months.map(([month, rows]) => (
        <List key={month} density="compact" edge="flush" header={<Text weight="semibold">{month}</Text>}>
          {rows.map((r, i) => (
            <ListItem key={i} align="first-line" label={<Text>{r.text}</Text>}
              description={<Text type="supporting" hasTabularNumbers>{[whenText(r), r.term].filter(Boolean).join(" · ")}</Text>}
              endContent={r.from && <Text type="supporting" hasTabularNumbers>{leftText(r, today)}</Text>} />
          ))}
        </List>
      ))}
      <VStack gap={2}>
        <Text type="supporting">{`The Registrar’s page goes up to ${readOn(dates.covers[1]).replace("read ", "")}. Later dates show here once they are posted.`}</Text>
        <Text type="supporting">Law, medicine and veterinary medicine <Link href="https://calendar.ucalgary.ca/acadsched" isExternalLink>may have other dates</Link>: check with the faculty.</Text>
      </VStack>
      <Sources list={[{ what: "All dates", kind: "fact", source: dates.credits[0].source, url: dates.source, date: readOn(dates.fetched) }]} />
    </VStack>
  );
}
