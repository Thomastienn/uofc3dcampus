// One award, whole: what it pays, when it closes and who it is for in sight, how to apply and who gave it folded. Opened from the list (AwardsPanel.tsx).
import { CollapsibleGroup } from "@astryxdesign/core/Collapsible";
import { List, ListItem } from "@astryxdesign/core/List";
import { MetadataList, MetadataListItem } from "@astryxdesign/core/MetadataList";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { CalendarClock, ExternalLink, FilePen, Info, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { cardQuery } from "../camera/cardLink";
import { fit, fits } from "../campus/facts/hints";
import { Sources } from "../campus/facts/Sources";
import { pageRead, readOn } from "../campus/facts/sources";
import { loadCourses, type CourseIndex } from "../courses/courses";
import { leftText, whenText } from "../dates/list";
import { ActionRow } from "../ui/card/ActionRow";
import { Fold } from "../ui/card/Fold";
import { Status } from "../ui/card/Status";
import { Header, size } from "../ui/Header";
import { awardCard, useLooked } from "../ui/search/recent/cards";
import { applicationOf, closing, noForm, pageOf, whoOf, type Award, type AwardsFile } from "./list";

const all = (xs: string[] | undefined, any: string) => xs?.join(", ") ?? any;

/** The award's own day, or the days of the application that covers it. */
function When({ a, file, today }: { a: Award; file: AwardsFile; today: string }) {
  const form = applicationOf(a, file.applications), { state } = closing(a, file.applications, today);
  if (a.closes) {
    const day = `${whenText({ from: a.closes })}, ${a.closes.slice(0, 4)}`;
    return state === "past" ? <Status tone="error" icon={CalendarClock} say="Closed" when={day} sub={<Text color="secondary">It may open again.</Text>} />
      : <Status tone={state ? "warning" : "neutral"} icon={CalendarClock} say={`Apply by ${day}`} sub={<Text color="secondary">{leftText({ from: a.closes }, today)}</Text>} />;
  }
  const say = form && [form.open && `opens ${form.open}`, form.close && `closes ${form.close}`].filter(Boolean).join(", ");
  return <Status tone="neutral" icon={CalendarClock} say={say ? say[0].toUpperCase() + say.slice(1) : noForm(a) ?? "No exact day to apply by is given"} />;
}

export function AwardCard({ award: a, file, today, onBack, onClose }: { award: Award; file: AwardsFile; today: string; onBack: () => void; onClose: () => void }) {
  useLooked(awardCard(a));
  const [ix, setIx] = useState<CourseIndex | null>(null);
  useEffect(() => { if (a.majors) void loadCourses().then(setIx); }, [a]);
  const [credit, calendar] = file.credits, date = readOn(file.fetched), form = a.closes ? undefined : applicationOf(a, file.applications);
  const past = closing(a, file.applications, today).state === "past", how = a.apply?.replace(/^My UCalgary Portal:\s*/i, "") ?? "", kind = a.type?.join(", "), whose = a.pages ? "Students’ Union" : "Registrar";
  return (
    <VStack gap={4}>
      <VStack gap={3} data-peek="open">
        <Header title={a.name} sub={[a.value, a.pages && "Students’ Union"].filter(Boolean).join(" · ")} share={cardQuery({ card: "award", id: a.id })} back={onBack} onClose={onClose} />
        <When a={a} file={file} today={today} />
        <ActionRow actions={[
          !!a.applyUrl && { label: "How to apply", icon: FilePen, hint: a.apply, href: a.applyUrl },
          pageOf(a) !== a.applyUrl && { label: "Award page", icon: ExternalLink, hint: `Page on the ${whose}’s site`, href: pageOf(a) },
        ]} />
      </VStack>
      <CollapsibleGroup hasDividers density={size === "lg" ? "spacious" : "balanced"}>
        <Fold value="who" icon={Users} title="Who it is for" hint={fit("Who it is for", whoOf(a))}>
          <VStack gap={3} paddingBlock={2}>
            {a.about && <List listStyle="disc" density="compact">{a.about.map((x, i) => <ListItem key={i} label={<Text>{x}</Text>} />)}</List>}
            <MetadataList label={{ position: "start", width: "40%" }}>
              <MetadataListItem label="Faculty">{all(a.faculties, "Any")}</MetadataListItem>
              {a.majors && <MetadataListItem label="Major">{a.majors.map((m) => ix?.names[m] ?? m).join(", ")}</MetadataListItem>}
              <MetadataListItem label="Going into">{a.years ? `${a.years.join(", ")} year`.replace(/(Final|Graduating) year$/, "$1") : "Any year"}</MetadataListItem>
              <MetadataListItem label="Residency">{all(a.residency, "Any")}</MetadataListItem>
              {a.special && <MetadataListItem label="Only for">{a.special.join(", ")}</MetadataListItem>}
              {a.teams && <MetadataListItem label="Team">{a.teams.join(", ")}</MetadataListItem>}
            </MetadataList>
          </VStack>
        </Fold>
        {(a.apply || past) && (
          <Fold value="apply" icon={FilePen} title="Applying" hint={fits("Applying", how) ? how : undefined}>
            <VStack gap={2} paddingBlock={2}>
              {a.apply && <Text>{a.apply}</Text>}
              {form && <Text>{`One form covers this and every award under “${form.name}”.`}</Text>}
              {form?.papers && <Text>{`Documents: ${form.papers}`}</Text>}
              {past && <Text>{`The ${whose}’s page still has the old day.`}</Text>}
            </VStack>
          </Fold>
        )}
        {(kind || a.count || a.donor || a.story) && (
          <Fold value="about" icon={Info} title="About this award" hint={kind}>
            <VStack gap={3} paddingBlock={2}>
              <MetadataList label={{ position: "start", width: "40%" }}>
                {kind && <MetadataListItem label="Type">{kind}</MetadataListItem>}
                {a.count && <MetadataListItem label="How many">{a.count}</MetadataListItem>}
                {a.donor && <MetadataListItem label="Given by">{a.donor}</MetadataListItem>}
              </MetadataList>
              {a.story && <Text>{a.story}</Text>}
            </VStack>
          </Fold>
        )}
      </CollapsibleGroup>
      <Sources list={a.pages ? a.pages.map((p) => ({ what: "This award", kind: "fact", source: a.donor!, url: p.url, date: pageRead(p) }))
        : [{ what: "This award", kind: "fact", source: credit.source.replace(/,.*/, ""), url: pageOf(a), date }, { what: calendar.what, kind: "fact", source: calendar.source, url: calendar.url, date }]} />
    </VStack>
  );
}
