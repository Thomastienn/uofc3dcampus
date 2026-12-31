// One award, whole: what it pays, when it closes and who it is for in sight, how to apply and who gave it folded. Opened from the list (AwardsPanel.tsx).
import { CollapsibleGroup } from "@astryxdesign/core/Collapsible";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Award as Medal, Backpack, CalendarClock, Earth, ExternalLink, FilePen, Files, GraduationCap, HandCoins, Info, Paperclip, PencilLine, ScrollText, Shirt, UserRoundCheck, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { cardQuery } from "../camera/cardLink";
import { fit, fits } from "../campus/facts/hints";
import { Sources } from "../campus/facts/Sources";
import { pageRead, readOn } from "../campus/facts/sources";
import { day, loadCourses, type CourseIndex } from "../courses/courses";
import { leftText, whenText } from "../dates/list";
import type { Window } from "../dates/strips/year";
import { YearStrip } from "../dates/strips/YearStrip";
import { ActionRow } from "../ui/card/ActionRow";
import { FactRow } from "../ui/card/FactRow";
import { Fold } from "../ui/card/Fold";
import { Status } from "../ui/card/Status";
import { Header, size } from "../ui/Header";
import { awardCard, useLooked } from "../ui/search/recent/cards";
import "./awards.css";
import { applicationOf, closing, daysOf, lastDay, noForm, opensOn, pageOf, paragraphs, whoOf, type Award, type AwardsFile } from "./list";

/** The year from this month on, with the days to apply in, or the last of them alone. */
const Year = ({ today, ...of }: { window: Window; say: string; today: string }) => (
  <span className="award-year">
    <span className="award-months" aria-hidden>{[..."JFMAMJJASOND"].map((_, i, all) => <span key={i}>{all[(i + Number(today.slice(5, 7)) - 1) % 12]}</span>)}</span>
    <YearStrip windows={[of]} today={today} hue="pink" isFirst />
  </span>
);

/** Whether one can apply now, or from when: the award's own day, or the days of the application that covers it along the year. */
function When({ a, file, today }: { a: Award; file: AwardsFile; today: string }) {
  const form = applicationOf(a, file.applications), days = form && daysOf(form), last = lastDay(a, file.applications, today), { state } = closing(a, file.applications, today);
  if (a.closes) {
    const by = `${whenText({ from: a.closes })}, ${a.closes.slice(0, 4)}`, opens = opensOn(a);
    return state === "past" ? <Status tone="error" icon={CalendarClock} say="Closed" when={by} sub={<Text color="secondary">It may open again.</Text>} /> : (
      <VStack gap={2}>
        <Status tone={state ? "warning" : "neutral"} icon={CalendarClock} say={`Apply by ${by}`} sub={<Text color="secondary">{opens && opens > today ? `Opens ${whenText({ from: opens })}` : leftText({ from: a.closes }, today)}</Text>} />
        <Year window={{ from: opens?.slice(5), to: a.closes.slice(5) }} say={[opens, a.closes].flatMap((x) => (x ? [day(x)] : [])).join(" to ")} today={today} />
      </VStack>
    );
  }
  if (days)
    return (
      <VStack gap={2}>
        <Status tone={state ? "warning" : last ? "success" : "neutral"} icon={CalendarClock} say={last ? "Open now" : `Opens ${days.open}`} when={last && `until ${days.last}`} sub={state && <Text color="secondary">{`Closes ${leftText({ from: last! }, today).toLowerCase()}`}</Text>} />
        <Year window={days.window} say={`${days.open} to ${days.last}`} today={today} />
        {days.more && <Text color="secondary">{days.more}</Text>}
      </VStack>
    );
  const say = form && [form.open && `opens ${form.open}`, form.close && `closes ${form.close}`].filter(Boolean).join(", ");
  return <Status tone="neutral" icon={CalendarClock} say={say ? say[0].toUpperCase() + say.slice(1) : noForm(a) ?? "No exact day to apply by is given"} />;
}

export function AwardCard({ award: a, file, today, onBack, onClose }: { award: Award; file: AwardsFile; today: string; onBack: () => void; onClose: () => void }) {
  useLooked(awardCard(a));
  const [ix, setIx] = useState<CourseIndex | null>(null);
  useEffect(() => { if (a.majors) void loadCourses().then(setIx); }, [a]);
  const [credit, calendar] = file.credits, date = readOn(file.fetched), form = a.closes ? undefined : applicationOf(a, file.applications), days = form && daysOf(form);
  const past = closing(a, file.applications, today).state === "past", how = a.apply?.replace(/^My UCalgary Portal:\s*/i, "") ?? "", kind = a.type?.join(", "), whose = a.pages ? "Students’ Union" : "Registrar";
  return (
    <VStack gap={4}>
      <VStack gap={3} data-peek="open">
        <Header title={a.name} sub={[a.value.replace(/\d{4,}/g, (n) => Number(n).toLocaleString("en-CA")), a.pages && "Students’ Union"].filter(Boolean).join(" · ")} share={cardQuery({ card: "award", id: a.id })} back={onBack} onClose={onClose} />
        <When a={a} file={file} today={today} />
        <ActionRow actions={[
          !!a.applyUrl && { label: "How to apply", icon: FilePen, hint: a.apply, href: a.applyUrl },
          pageOf(a) !== a.applyUrl && { label: "Award page", icon: ExternalLink, hint: `Page on the ${whose}’s site`, href: pageOf(a) },
        ]} />
      </VStack>
      <CollapsibleGroup hasDividers density={size === "lg" ? "spacious" : "balanced"}>
        <Fold value="who" icon={Users} title="Who it is for" hint={fit("Who it is for", whoOf(a))}>
          <VStack gap={3} paddingBlock={2}>
            <VStack gap={2}>
              {a.special && <FactRow icon={UserRoundCheck}><Text>{`${a.special.join(", ")} only`}</Text></FactRow>}
              {a.teams && <FactRow icon={Shirt}><Text>{`Team: ${a.teams.join(", ")}`}</Text></FactRow>}
              <FactRow icon={GraduationCap}><Text>{a.faculties?.join(", ") ?? "Any faculty"}</Text></FactRow>
              {a.majors && <FactRow icon={ScrollText}><Text>{`Major: ${a.majors.map((m) => ix?.names[m] ?? m).join(", ")}`}</Text></FactRow>}
              <FactRow icon={Backpack}><Text>{a.years ? `Going into ${a.years.join(", ").toLowerCase()} year`.replace("Going into graduating", "Graduating") : "Any year"}</Text></FactRow>
              <FactRow icon={Earth}><Text>{a.residency ? `${a.residency.join(", ")} students` : "Any residency"}</Text></FactRow>
            </VStack>
            {a.about && <List listStyle="disc" density="compact">{a.about.flatMap((x) => x.split(" • ")).map((x, i) => <ListItem key={i} label={<Text>{x}</Text>} />)}</List>}
          </VStack>
        </Fold>
        {(a.apply || past) && (
          <Fold value="apply" icon={FilePen} title="Applying" hint={fits("Applying", how) ? how : undefined}>
            <VStack gap={2} paddingBlock={2}>
              <FactRow icon={PencilLine}>{a.apply && <Text display="block">{a.apply}</Text>}{past && <Text type="supporting" color="secondary">{`The ${whose}’s page still has the old day.`}</Text>}</FactRow>
              {form && !a.name.startsWith(form.name) && <FactRow icon={Files}><Text>{`One form covers this and every award under “${form.name}”.`}</Text></FactRow>}
              {days && <FactRow icon={CalendarClock}><Text>{`Opens ${days.open}, closes ${days.last}`}</Text></FactRow>}
              {form?.papers && <FactRow icon={Paperclip}><Text>{`Documents: ${form.papers.replace(/(\d) (?=[A-Z])/g, "$1, ")}`}</Text></FactRow>}
            </VStack>
          </Fold>
        )}
        {(kind || a.count || a.donor || a.story) && (
          <Fold value="about" icon={Info} title="About this award" hint={kind}>
            <VStack gap={2} paddingBlock={2}>
              {a.count && <FactRow icon={Medal}><Text>{`How many: ${a.count}`}</Text></FactRow>}
              {a.donor && <FactRow icon={HandCoins}><Text>{`Given by ${a.donor}`}</Text></FactRow>}
              {a.story && paragraphs(a.story).map((x, i) => <Text key={i}>{x}</Text>)}
            </VStack>
          </Fold>
        )}
        <Sources list={a.pages ? a.pages.map((p) => ({ what: "This award", kind: "fact", source: a.donor!, url: p.url, date: pageRead(p) }))
          : [{ what: "This award", kind: "fact", source: credit.source.replace(/,.*/, ""), url: pageOf(a), date }, { what: calendar.what, kind: "fact", source: calendar.source, url: calendar.url, date }]} />
      </CollapsibleGroup>
    </VStack>
  );
}
