// One award, whole: what it pays, who it is for, how and when to apply, who gave it. Opened from the list (AwardsPanel.tsx).
import { Card } from "@astryxdesign/core/Card";
import { Link } from "@astryxdesign/core/Link";
import { MetadataList, MetadataListItem } from "@astryxdesign/core/MetadataList";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { useEffect, useState } from "react";
import { cardQuery } from "../camera/cardLink";
import { Sources } from "../campus/facts/Sources";
import { pageRead, readOn } from "../campus/facts/sources";
import { loadCourses, type CourseIndex } from "../courses/courses";
import { leftText, whenText } from "../dates/list";
import { Header } from "../ui/Header";
import { awardCard, useLooked } from "../ui/search/recent/cards";
import { applicationOf, noForm, isPast, pageOf, type Award, type AwardsFile } from "./list";

const all = (xs: string[] | undefined, any: string) => xs?.join(", ") ?? any;

/** When and how: the award's own day, or the days of the application that covers it. */
function Apply({ a, file, today }: { a: Award; file: AwardsFile; today: string }) {
  const form = applicationOf(a, file.applications), day = a.closes && whenText({ from: a.closes });
  return (
    <Card variant="muted" padding={3}>
      <VStack gap={1}>
        {a.closes ? <Text weight="semibold">{isPast(a, today) ? `Closed ${day}, ${a.closes.slice(0, 4)}` : `Apply by ${day}, ${a.closes.slice(0, 4)} · ${leftText({ from: a.closes }, today)}`}</Text>
          : form ? <Text weight="semibold">{[form.open && `Opens ${form.open}`, form.close && `closes ${form.close}`].filter(Boolean).join(", ")}</Text>
          : <Text weight="semibold">{noForm(a) ?? "No exact day to apply by is given"}</Text>}
        {isPast(a, today) && <Text>{`It may open again. The ${a.pages ? "Students' Union" : "Registrar"}'s page still has the old day.`}</Text>}
        {form && !a.closes && <Text>{`One form covers this and every award under “${form.name}”.`}</Text>}
        {form?.papers && !a.closes && <Text type="supporting">{`Documents: ${form.papers}`}</Text>}
        {a.apply && (a.applyUrl ? <Link href={a.applyUrl} isExternalLink>{a.apply}</Link> : <Text type="supporting">{a.apply}</Text>)}
      </VStack>
    </Card>
  );
}

export function AwardCard({ award: a, file, today, onBack, onClose }: { award: Award; file: AwardsFile; today: string; onBack: () => void; onClose: () => void }) {
  useLooked(awardCard(a));
  const [ix, setIx] = useState<CourseIndex | null>(null);
  useEffect(() => { if (a.majors) void loadCourses().then(setIx); }, [a]);
  const [form, calendar] = file.credits, date = readOn(file.fetched);
  return (
    <VStack gap={4}>
      <VStack gap={3} data-peek="open">
        <Header title={a.name} sub={[a.value, a.type?.join(", ")].filter(Boolean).join(" · ")} share={cardQuery({ card: "award", id: a.id })} back={onBack} onClose={onClose} />
        <Apply a={a} file={file} today={today} />
      </VStack>
      {a.about && <VStack gap={2}>{a.about.map((x, i) => <Text key={i}>{x}</Text>)}</VStack>}
      <MetadataList label={{ position: "start", width: "40%" }}>
        <MetadataListItem label="Faculty">{all(a.faculties, "Any")}</MetadataListItem>
        {a.majors && <MetadataListItem label="Major">{a.majors.map((m) => ix?.names[m] ?? m).join(", ")}</MetadataListItem>}
        <MetadataListItem label="Going into">{a.years ? `${a.years.join(", ")} year`.replace(/(Final|Graduating) year$/, "$1") : "Any year"}</MetadataListItem>
        <MetadataListItem label="Residency">{all(a.residency, "Any")}</MetadataListItem>
        {a.special && <MetadataListItem label="Only for">{a.special.join(", ")}</MetadataListItem>}
        {a.teams && <MetadataListItem label="Team">{a.teams.join(", ")}</MetadataListItem>}
        {a.count && <MetadataListItem label="How many">{a.count}</MetadataListItem>}
        {a.donor && <MetadataListItem label="Given by">{a.donor}</MetadataListItem>}
      </MetadataList>
      {a.story && <Text color="secondary">{a.story}</Text>}
      <Sources list={a.pages ? a.pages.map((p) => ({ what: "This award", kind: "fact", source: a.donor!, url: p.url, date: pageRead(p) })) : [{ what: "This award", kind: "fact", source: form.source.replace(/,.*/, ""), url: pageOf(a), date }, { what: calendar.what, kind: "fact", source: calendar.source, url: calendar.url, date }]} />
    </VStack>
  );
}
