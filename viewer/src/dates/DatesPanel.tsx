// The university's dates (list.ts), opened from the Dates chip under the search field or a date found by search: the term as
// a bar with today on it, then all still to come by month and day, the nearest months first, each kind in its own colour
// and alone if wanted, and a calendar to follow.
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { ToggleButton, ToggleButtonGroup } from "@astryxdesign/core/ToggleButton";
import { VStack } from "@astryxdesign/core/VStack";
import { Award, CalendarDays, CalendarPlus, CircleDollarSign, ClipboardPen, ExternalLink, GraduationCap, Presentation, TreePalm, type LucideIcon } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { cardQuery } from "../camera/cardLink";
import { loadAcademic } from "../campus/facts/facts";
import type { AcademicDates } from "../campus/facts/hours/academic";
import { campusIso } from "../campus/facts/hours/hours";
import { Sources } from "../campus/facts/Sources";
import { dayIn, isOld, LIMIT, readOn } from "../campus/facts/sources";
import { sceneDate } from "../life/clock";
import type { Hue } from "../ui/card/Disc";
import { toPicked } from "../ui/card/scroller";
import { Header, size } from "../ui/Header";
import "./dates.css";
import { byDay, byMonth, coming, dateRows, dayText, KINDS, leftText, nearText, type DateRow, type Kind } from "./list";
import { TermStrip } from "./strips/TermStrip";

/** A kind's icon and colour, the same on its chip and its rows. */
const LOOK: Record<Kind, { icon: LucideIcon; hue: Hue }> = {
  classes: { icon: Presentation, hue: "blue" }, off: { icon: TreePalm, hue: "green" }, fees: { icon: CircleDollarSign, hue: "red" }, enrolment: { icon: ClipboardPen, hue: "purple" },
  awards: { icon: Award, hue: "pink" }, graduation: { icon: GraduationCap, hue: "teal" }, other: { icon: CalendarDays, hue: "gray" },
};

/** Months shown before "Show later dates". */
const MONTHS = 2;

/** The calendars that can follow the dates of a kind, or all; from the card's menu, so the first of them takes the focus. */
function FollowCalendar({ kind, label }: { kind: Kind | null; label: string }) {
  const feed = `webcal://${location.host}/api/dates.ics${kind ? `?kind=${kind}` : ""}`, card = useRef<HTMLDivElement>(null);
  useEffect(() => card.current?.querySelector("a")?.focus(), []);
  return (
    <Card ref={card} variant="muted" padding={3}>
      <List edge="flush" header={<VStack gap={0}><Text weight="semibold">{label}</Text><Text type="supporting">Updates when the university changes a date.</Text></VStack>}>
        <ListItem label="Apple or Outlook" startContent={<CalendarPlus size={18} aria-hidden />} href={feed} />
        <ListItem label="Google Calendar" description="On a computer only" startContent={<CalendarPlus size={18} aria-hidden />} endContent={<ExternalLink size={16} aria-hidden />} href={`https://calendar.google.com/calendar/render?cid=${encodeURIComponent(feed)}`} target="_blank" rel="noopener noreferrer" />
      </List>
    </Card>
  );
}

function Icon({ k }: { k: Kind }) {
  const { icon: I, hue } = LOOK[k];
  return <I size={18} aria-hidden style={{ flex: "none", color: `var(--color-icon-${hue})` }} />;
}

/** A day's dates, its date once at their left. mixed: of several kinds, whose icons tell them apart. isNext: the first to come, which says how far off it is
 *  at any distance. peek: the row a phone's sheet opens down to. */
function Day({ day, rows, today, mixed, isNext, peek }: { day: string | null; rows: DateRow[]; today: string; mixed: boolean; isNext: boolean; peek: boolean }) {
  const near = day && day !== "now" && (isNext ? leftText({ from: day }, today) : nearText(day, today));
  return (
    <ListItem align="start" data-peek={peek ? "open" : undefined}
      startContent={day && (
        <VStack gap={0} hAlign="center" width={36}>
          <Text weight="semibold" hasTabularNumbers>{day === "now" ? "Now" : Number(day.slice(8))}</Text>
          {day !== "now" && <Text type="supporting">{dayText(day).slice(0, 3)}</Text>}
        </VStack>
      )}
      label={
        <VStack gap={3}>
          {rows.map((r, i) => {
            const more = !r.from ? [r.term, r.printed].filter(Boolean).join(" · ") : [!i && near, r.to && `Until ${dayText(r.to)}`].filter(Boolean).join(" · ");
            return (
              <HStack key={i} gap={3} vAlign="center">
                {mixed && <Icon k={r.kind} />}
                <StackItem size="fill"><VStack gap={0}><Text>{r.text}</Text>{more && <Text type="supporting">{more}</Text>}</VStack></StackItem>
              </HStack>
            );
          })}
        </VStack>
      } />
  );
}

/** kind: the one shown, null for all; held by App, so a search can open the panel at one. */
export function DatesPanel({ kind, onKind, onClose }: { kind: Kind | null; onKind: (k: Kind | null) => void; onClose: () => void }) {
  const [dates, setDates] = useState<AcademicDates | "failed" | null>(null), [all, setAll] = useState(false), [follow, setFollow] = useState(false);
  useEffect(() => void loadAcademic().then((d) => setDates(d ?? "failed")), []);
  const today = campusIso(sceneDate(location.search)).slice(0, 10);
  const left = useMemo(() => (dates && dates !== "failed" ? coming(dateRows(dates), today) : []), [dates, today]);
  const share = cardQuery({ card: "list", id: "dates", kind: kind ?? undefined });
  if (!dates || dates === "failed")
    return <Header title="University dates" sub={dates ? "Could not load the dates. Check your connection." : "Loading…"} share={share} onClose={onClose} />;

  const picked = left.filter((r) => !kind || r.kind === kind), months = byMonth(picked, today), next = picked.find((r) => r.from && r.from >= today)?.from;
  const label = `Add ${KINDS.find((k) => k.id === kind)?.label.toLowerCase() ?? "dates"} to your calendar`, shown = all || kind ? months : months.slice(0, MONTHS);
  return (
    <VStack gap={5}>
      <Header title="University dates" sub={`Checked ${dayText(dates.fetched).replace(/^\w+, /, "")}${isOld(dates.fetched, LIMIT.dates) ? ", may have changed" : ""}`}
        share={share} more={[{ label, icon: CalendarPlus, onClick: () => setFollow(!follow) }]} onClose={onClose} />
      {follow && <FollowCalendar kind={kind} label={label} />}
      {!kind && <TermStrip dates={dates} today={today} />}
      <HStack ref={toPicked} className="ui-kinds dates-kinds">
        <ToggleButtonGroup size={size} label="Kind of date" value={kind} onChange={(v) => onKind(v as Kind | null)}>
          {KINDS.filter((k) => left.some((r) => r.kind === k.id)).map((k) => <ToggleButton key={k.id} value={k.id} label={k.label} className="ui-filter" icon={<Icon k={k.id} />}>{k.label.split(" and ")[0]}</ToggleButton>)}
        </ToggleButtonGroup>
      </HStack>
      {!picked.length && <Text color="secondary">None still to come on the Registrar’s page.</Text>}
      {shown.map(([month, rows], i) => (
        <List key={month} density="balanced" edge="flush" header={<Heading level={3}>{month}</Heading>}>
          {byDay(rows, today).map(([day, rs], j, days) => <Day key={day} day={day} rows={rs} today={today} mixed={!kind} isNext={!!day && day === next} peek={!i && j === Math.min(2, days.length - 1)} />)}
        </List>
      ))}
      {shown.length < months.length && <Button size={size} label="Show later dates" onClick={() => setAll(true)} />}
      <VStack gap={1}>
        {shown.length === months.length && <Text type="supporting">{`Posted up to ${dayIn(dates.covers[1])} so far.`}</Text>}
        <Text type="supporting">Law, medicine and veterinary medicine <Link href="https://calendar.ucalgary.ca/acadsched" isExternalLink>may differ</Link>.</Text>
        <Sources list={[{ what: "All dates", kind: "fact", source: dates.credits[0].source, url: dates.source, date: readOn(dates.fetched) }]} />
      </VStack>
    </VStack>
  );
}
