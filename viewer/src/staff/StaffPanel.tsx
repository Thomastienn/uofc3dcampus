// A person's card, from the public staff directory: jobs, office, work email and phone as it prints them, and the way to the office.
import { Link } from "@astryxdesign/core/Link";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { BriefcaseBusiness, ExternalLink, Mail, MapPin, Phone, Star } from "lucide-react";
import { useEffect, useState } from "react";
import { cardQuery } from "../camera/cardLink";
import { Sources } from "../campus/facts/Sources";
import { rateUrl } from "../courses/courses";
import { roomOf } from "../findings/OfficeLine";
import { ActionRow } from "../ui/card/ActionRow";
import { Fold } from "../ui/card/Fold";
import { Header } from "../ui/Header";
import { personCard, useLooked } from "../ui/search/recent/cards";
import { actions, ui } from "../ui/store";
import { isTeacher, loadStaff, officeText, personId, plainName, staffSources, type Person, type StaffFile } from "./staff";

const Row = ({ icon: Icon, children }: { icon: typeof Mail; children: React.ReactNode }) => (
  <HStack gap={2} vAlign="start"><Icon size={16} aria-hidden className="ui-fact-icon" /><VStack gap={0}>{children}</VStack></HStack>
);

/** teaches: opened from a course they teach, so also for a title that does not say so ("Department Head"). */
export function StaffPanel({ person: p, teaches, onClose }: { person: Person; teaches: boolean; onClose: () => void }) {
  useLooked(personCard(p));
  const [file, setFile] = useState<StaffFile | null>(null);
  useEffect(() => void loadStaff().then(setFile), []);
  const show = (o: NonNullable<Person["offices"]>[number]) => {
    const room = roomOf(o);
    room ? actions.pickRoom(room) : actions.selectBuilding(o.building);
  };
  return (
    <VStack gap={4}>
      <VStack gap={3} data-peek="open">
        <Header title={p.name} sub={[p.jobs[0].title, p.jobs[0].unit].filter(Boolean).join(", ")} share={cardQuery({ card: "person", id: personId(p) })} onClose={onClose} />
        <ActionRow actions={[
          ...(p.offices ?? []).map((o, _, all) => ({ label: all.length > 1 ? officeText(o) : "Show on map", icon: MapPin, hint: `Show ${officeText(o)} on the map`, onClick: () => show(o) })),
          !!p.email && { label: "Email", icon: Mail, href: `mailto:${p.email}` },
          !!p.phone && { label: "Call", icon: Phone, href: `tel:+1-${p.phone}` },
          { label: "Directory", icon: ExternalLink, hint: "Page in the staff directory", href: p.url },
        ]} />
        <VStack gap={2}>
          {p.offices?.map((o) => (
            <Row key={officeText(o)} icon={MapPin}>
              <Text>{`Office ${o.room ? officeText(o) : `in ${ui.get().buildings.find((b) => b.id === o.building)?.name ?? o.building}`}`}</Text>
              {!o.room && <Text color="secondary">The room is not on our plans.</Text>}
            </Row>
          ))}
          {!p.offices && <Row icon={MapPin}><Text color="secondary">No office known on our map.</Text></Row>}
          {p.email && <Row icon={Mail}><Link href={`mailto:${p.email}`}>{p.email}</Link></Row>}
          {p.phone && <Row icon={Phone}><Link href={`tel:+1-${p.phone}`}>{p.phone}</Link></Row>}
          {(teaches || isTeacher(p)) && <Row icon={Star}><Link href={rateUrl(plainName(p))} isExternalLink>Search Rate My Professors</Link></Row>}
        </VStack>
      </VStack>
      {p.jobs.length > 1 && (
        <Fold defaultIsOpen={false} icon={BriefcaseBusiness} hue="teal" title="Other roles" hint={p.jobs.slice(1).map((j) => j.title).join(", ")}>
          <VStack gap={2} paddingBlock={2}>
            {p.jobs.slice(1).map((j, i) => <VStack key={i} gap={0}><Text>{j.title}</Text>{j.unit && <Text type="supporting">{j.unit}</Text>}</VStack>)}
          </VStack>
        </Fold>
      )}
      {file && <Sources list={staffSources(file, p)} />}
    </VStack>
  );
}
