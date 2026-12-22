// A person's card, from the public staff directory: jobs, office, work email and phone as it prints them, and the way to the office.
import { Button } from "@astryxdesign/core/Button";
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { Link } from "@astryxdesign/core/Link";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Mail, MapPin, Phone } from "lucide-react";
import { useEffect, useState } from "react";
import { Sources } from "../campus/facts/Sources";
import { roomOf } from "../findings/OfficeLine";
import { Header, size } from "../ui/Header";
import { actions, ui } from "../ui/store";
import { loadStaff, officeText, staffSources, type Person, type StaffFile } from "./staff";

const Row = ({ icon: Icon, children }: { icon: typeof Mail; children: React.ReactNode }) => (
  <HStack gap={2} vAlign="start"><Icon size={16} aria-hidden className="ui-fact-icon" /><VStack gap={0}>{children}</VStack></HStack>
);

export function StaffPanel({ person: p, onClose }: { person: Person; onClose: () => void }) {
  const [file, setFile] = useState<StaffFile | null>(null);
  useEffect(() => void loadStaff().then(setFile), []);
  const show = (o: NonNullable<Person["offices"]>[number]) => {
    const room = roomOf(o);
    room ? actions.pickRoom(room) : actions.selectBuilding(o.building);
    onClose();
  };
  return (
    <VStack gap={4}>
      <VStack gap={3} data-peek="open">
        <Header title={p.name} sub={p.jobs[0].title} onClose={onClose} />
        <VStack gap={2}>
          {p.jobs[0].unit && <Text>{p.jobs[0].unit}</Text>}
          {p.offices?.map((o) => (
            <Row key={officeText(o)} icon={MapPin}>
              <Text>{`Office ${o.room ? officeText(o) : `in ${ui.get().buildings.find((b) => b.id === o.building)?.name ?? o.building}`}`}</Text>
              {!o.room && <Text color="secondary">The room is not on our plans.</Text>}
            </Row>
          ))}
          {!p.offices && <Row icon={MapPin}><Text color="secondary">No office known on our map.</Text></Row>}
          {p.email && <Row icon={Mail}><Link href={`mailto:${p.email}`}>{p.email}</Link></Row>}
          {p.phone && <Row icon={Phone}><Link href={`tel:+1-${p.phone}`}>{p.phone}</Link></Row>}
        </VStack>
        <HStack gap={2} wrap="wrap">
          {p.offices?.map((o, i) => <Button key={officeText(o)} size={size} variant={i ? "secondary" : "primary"} icon={<MapPin size={16} />} label={`Show ${officeText(o)} on the map`} onClick={() => show(o)} />)}
          <Button size={size} label="Directory page" href={p.url} target="_blank" rel="noopener" />
        </HStack>
      </VStack>
      {p.jobs.length > 1 && (
        <Collapsible defaultIsOpen={false} trigger={<Text weight="semibold">Other roles</Text>}>
          <VStack gap={2} paddingBlock={2}>
            {p.jobs.slice(1).map((j, i) => <VStack key={i} gap={0}><Text>{j.title}</Text>{j.unit && <Text type="supporting">{j.unit}</Text>}</VStack>)}
          </VStack>
        </Collapsible>
      )}
      {file && <Sources list={staffSources(file, p)} />}
    </VStack>
  );
}
