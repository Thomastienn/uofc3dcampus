// Co-op and internship programs, one fold each (list.ts): when to apply, who can, how, what it costs, and the office on the map.
import { Collapsible, CollapsibleGroup } from "@astryxdesign/core/Collapsible";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Banknote, BriefcaseBusiness, CalendarClock, ExternalLink, GraduationCap, Hourglass, IdCard, Info, ListChecks, ListOrdered, Mail, MapPin, Phone } from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { cardQuery } from "../camera/cardLink";
import { campusIso } from "../campus/facts/hours/hours";
import { Sources } from "../campus/facts/Sources";
import { pageRead } from "../campus/facts/sources";
import { FACULTIES } from "../courses/degrees/faculties";
import { YearStrip } from "../dates/strips/YearStrip";
import { roomOf } from "../findings/OfficeLine";
import { sceneDate } from "../life/clock";
import { ActionRow } from "../ui/card/ActionRow";
import { Disc } from "../ui/card/Disc";
import { FactRow } from "../ui/card/FactRow";
import { Fold } from "../ui/card/Fold";
import { scroller } from "../ui/card/scroller";
import { Header, size } from "../ui/Header";
import { actions } from "../ui/store";
import { loadWork, whenShort, windowOf, workRead, type WorkProgram } from "./list";

type File = NonNullable<Awaited<ReturnType<typeof loadWork>>>;

const LEVELS = ["Undergraduate", "Graduate"] as const;
/** The topic's own icon and hue (ui/search/topics.ts), for a program of no one faculty. */
const WORK = { icon: BriefcaseBusiness, hue: "teal" } as const;

const Points = ({ of, style = "disc" }: { of: string[]; style?: "disc" | "decimal" }) => (
  <List listStyle={style} density="compact">{of.map((x) => <ListItem key={x} label={<Text>{x}</Text>} />)}</List>
);

function Program({ p, file, onLeave }: { p: WorkProgram; file: File; onLeave: () => void }) {
  const { office } = p, at = office && `${office.building} ${office.room}`;
  const show = () => { onLeave(); const room = roomOf(office!); room ? actions.pickRoom(room) : actions.selectBuilding(office!.building); };
  return (
    <VStack gap={4} paddingBlock={2}>
      <ActionRow actions={[
        !!at && { label: at, icon: MapPin, hint: `Show the office, ${at}, on the map`, onClick: show },
        { label: "Email", icon: Mail, hint: p.email, href: `mailto:${p.email}` },
        !!p.phone && { label: "Call", icon: Phone, hint: p.phone, href: `tel:+1-${p.phone}` },
        { label: "Website", icon: ExternalLink, hint: p.sources[0].source, href: p.sources[0].url },
      ]} />
      <VStack gap={2}>
        {p.when.map((w) => <FactRow key={w.text} icon={CalendarClock}><Text weight="semibold" display="block">{w.text}</Text><Text>{w.note}</Text></FactRow>)}
        <FactRow icon={Hourglass}><Text>{p.length}</Text></FactRow>
        {p.costs && <FactRow icon={Banknote}><Text>{p.costs}</Text></FactRow>}
      </VStack>
      <CollapsibleGroup hasDividers density={size === "lg" ? "spacious" : "balanced"}>
        <Fold value="needs" icon={ListChecks} title="What you need"><VStack gap={2} paddingBlock={2}><Points of={p.needs} />{p.disagree && <Text>{p.disagree}</Text>}</VStack></Fold>
        <Fold value="steps" icon={ListOrdered} title="How to join" hint={`${p.steps.length} steps`}><Points of={p.steps} style="decimal" /></Fold>
        <Fold value="good" icon={Info} title="Good to know"><Points of={p.good} /></Fold>
        {p.fields && <Fold value="majors" icon={GraduationCap} title="Majors with co-op" hint={p.fields.length}><Text>{p.fields.join(", ")}</Text></Fold>}
      </CollapsibleGroup>
      <Sources list={p.sources.map((s) => ({ what: p.name, kind: "fact", source: s.source, url: s.url, date: pageRead(workRead(file, s.url)) }))} />
    </VStack>
  );
}

/** line: what stands under the name, such as its year. */
const Row = ({ title, icon, line, children }: { title: string; icon: ReactNode; line?: ReactNode; children: ReactNode }) => (
  <Collapsible value={title} trigger={
    <HStack gap={3} vAlign="center" className="ui-fold">{icon}<StackItem size="fill"><Text weight="medium">{title}</Text>{line}</StackItem></HStack>
  }>{children}</Collapsible>
);
/** A program by its faculty's icon, over its year with the days to apply in. */
function ProgramRow({ p, file, today, onLeave }: { p: WorkProgram; file: File; today: string; onLeave: () => void }) {
  const isFirst = p === file.programs[0];
  const { icon, hue } = FACULTIES.find((f) => f.label === p.who || p.name.startsWith(f.label)) ?? WORK;
  const windows = p.when.flatMap(({ text }) => { const window = windowOf(text); return window ? { window, say: whenShort(text) } : []; });
  return <Row title={p.name} icon={<Disc icon={icon} hue={hue} />} line={windows.length > 0 && <YearStrip windows={windows} today={today} hue={WORK.hue} isFirst={isFirst} />}><Program p={p} file={file} onLeave={onLeave} /></Row>;
}

/** What App holds of the list, for Back from an office on the map. work: the program open, "" for none. */
export interface WorkAt { work: string; top?: number }

export function WorkPanel({ at, onAt, onClose }: { at: WorkAt; onAt: (at: WorkAt) => void; onClose: () => void }) {
  const [file, setFile] = useState<File | null>(), today = campusIso(sceneDate(location.search)).slice(0, 10), body = useRef<HTMLDivElement>(null);
  useEffect(() => void loadWork().then(setFile), []);
  useLayoutEffect(() => { if (file) scroller(body.current)?.scrollTo(0, at.top ?? 0); }, [file]);
  return (
    <VStack gap={4} ref={body}>
      <VStack data-peek><Header title="Co-op and internships" sub={file ? "When to apply, by program" : file === null ? "Could not load them. Check your connection." : "Loading…"} share={cardQuery({ card: "list", id: "work" })} onClose={onClose} /></VStack>
      {file && LEVELS.map((level, i) => (
        <VStack key={level} gap={2} data-peek={i ? undefined : "open"}>
          <Heading level={3}>{level}</Heading>
          <CollapsibleGroup hasDividers density={size === "lg" ? "spacious" : "balanced"} value={at.work} onChange={(v) => onAt({ work: String(v) })}>
            {file.programs.filter((p) => p.level === level).map((p) => <ProgramRow key={p.name} p={p} file={file} today={today} onLeave={() => onAt({ ...at, top: scroller(body.current)?.scrollTop })} />)}
          </CollapsibleGroup>
        </VStack>
      ))}
      {file && (
        <CollapsibleGroup hasDividers density={size === "lg" ? "spacious" : "balanced"}>
          <Row title="International students" icon={<Disc icon={IdCard} />} line={<Text color="secondary" display="block">{file.international.text.replace(/(?<=\. ).*\. (?=[A-Z])/, "")}</Text>}>
            <VStack gap={2} paddingBlock={2}>
              <Text>{file.international.text}</Text>
              <Sources list={[{ what: "Work permits", kind: "fact", source: file.international.source, url: file.international.url, date: pageRead(workRead(file, file.international.url)) }]} />
            </VStack>
          </Row>
        </CollapsibleGroup>
      )}
    </VStack>
  );
}
