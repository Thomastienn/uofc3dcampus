// Co-op and internship programs, one fold each (list.ts): when to apply, who can, how, what it costs, and the office on the map.
import { Collapsible, CollapsibleGroup } from "@astryxdesign/core/Collapsible";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { ExternalLink, Mail, MapPin, Phone } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { cardQuery } from "../camera/cardLink";
import { Sources } from "../campus/facts/Sources";
import { pageRead } from "../campus/facts/sources";
import { roomOf } from "../findings/OfficeLine";
import { ActionRow } from "../ui/card/ActionRow";
import { Header, size } from "../ui/Header";
import { actions } from "../ui/store";
import { loadWork, whenShort, workRead, type WorkProgram } from "./list";

type File = NonNullable<Awaited<ReturnType<typeof loadWork>>>;

const LEVELS = ["Undergraduate", "Graduate"] as const;

const Points = ({ title, of, style = "disc" }: { title: string; of: string[]; style?: "disc" | "decimal" }) => (
  <List listStyle={style} density="compact" header={<Text weight="semibold">{title}</Text>}>{of.map((x) => <ListItem key={x} label={<Text>{x}</Text>} />)}</List>
);

function Program({ p, file }: { p: WorkProgram; file: File }) {
  const { office } = p, at = office && `${office.building} ${office.room}`;
  const show = () => { const room = roomOf(office!); room ? actions.pickRoom(room) : actions.selectBuilding(office!.building); };
  return (
    <VStack gap={4} paddingBlock={2}>
      <ActionRow actions={[
        !!at && { label: at, icon: MapPin, hint: `Show the office, ${at}, on the map`, onClick: show },
        { label: "Email", icon: Mail, hint: p.email, href: `mailto:${p.email}` },
        !!p.phone && { label: "Call", icon: Phone, hint: p.phone, href: `tel:+1-${p.phone}` },
        { label: "Website", icon: ExternalLink, hint: p.sources[0].source, href: p.sources[0].url },
      ]} />
      <VStack gap={2}>{p.when.map((w) => <VStack key={w.text} gap={0}><Text weight="semibold">{w.text}</Text><Text>{w.note}</Text></VStack>)}</VStack>
      <VStack gap={0}><Text weight="semibold">How long</Text><Text>{p.length}</Text></VStack>
      <Points title="You need" of={p.needs} />
      {p.disagree && <Text>{p.disagree}</Text>}
      <Points title="Steps" of={p.steps} style="decimal" />
      {p.costs && <VStack gap={0}><Text weight="semibold">What it costs</Text><Text>{p.costs}</Text></VStack>}
      <Points title="Good to know" of={p.good} />
      {p.fields && <VStack gap={0}><Text weight="semibold">Majors with a co-op option</Text><Text>{p.fields.join(", ")}</Text></VStack>}
      <Sources list={p.sources.map((s) => ({ what: p.name, kind: "fact", source: s.source, url: s.url, date: pageRead(workRead(file, s.url)) }))} />
    </VStack>
  );
}

const Row = ({ title, hint, children }: { title: string; hint?: string; children: ReactNode }) => (
  <Collapsible value={title} trigger={
    <HStack gap={2} justify="between" wrap="wrap" className="ui-fold ui-fold-line"><Text weight="medium">{title}</Text>{hint && <Text color="secondary">{hint}</Text>}</HStack>
  }>{children}</Collapsible>
);

export function WorkPanel({ onClose }: { onClose: () => void }) {
  const [file, setFile] = useState<File | null>();
  useEffect(() => void loadWork().then(setFile), []);
  return (
    <VStack gap={4}>
      <VStack data-peek><Header title="Co-op and internships" sub={file ? "When to apply, by program" : file === null ? "Could not load them. Check your connection." : "Loading…"} share={cardQuery({ card: "list", id: "work" })} onClose={onClose} /></VStack>
      {file && LEVELS.map((level, i) => (
        <VStack key={level} gap={2} data-peek={i ? undefined : "open"}>
          <Heading level={3}>{level}</Heading>
          <CollapsibleGroup hasDividers density={size === "lg" ? "spacious" : "balanced"}>
            {file.programs.filter((p) => p.level === level).map((p) => <Row key={p.name} title={p.name} hint={whenShort(p)}><Program p={p} file={file} /></Row>)}
          </CollapsibleGroup>
        </VStack>
      ))}
      {file && (
        <CollapsibleGroup hasDividers density={size === "lg" ? "spacious" : "balanced"}>
          <Row title="International students" hint={`${file.international.text.split(".")[0]}, check your permit`}>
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
