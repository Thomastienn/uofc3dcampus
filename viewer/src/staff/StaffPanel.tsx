// A person's card, from the public staff directory: jobs, office, work email and phone as it prints them, and the way to the office.
import { CollapsibleGroup } from "@astryxdesign/core/Collapsible";
import { Link } from "@astryxdesign/core/Link";
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { BriefcaseBusiness, Contact, Mail, MapPin, Phone, Star } from "lucide-react";
import { useEffect, useState } from "react";
import { cardQuery } from "../camera/cardLink";
import { firstOf, fits } from "../campus/facts/hints";
import { Sources } from "../campus/facts/Sources";
import { rateUrl } from "../courses/courses";
import { roomOf } from "../findings/OfficeLine";
import { ActionRow } from "../ui/card/ActionRow";
import { Fold } from "../ui/card/Fold";
import { Header, size } from "../ui/Header";
import { personCard, useLooked } from "../ui/search/recent/cards";
import { actions, ui } from "../ui/store";
import { isTeacher, loadStaff, officeText, personId, plainName, staffSources, type Person, type StaffFile } from "./staff";

const Row = ({ icon: Icon, children }: { icon: typeof Mail; children: React.ReactNode }) => (
  <HStack gap={2} vAlign="center"><Icon size={16} aria-hidden className="ui-fact-icon" /><VStack gap={0}>{children}</VStack></HStack>
);

/** teaches: opened from a course they teach, so also for a title that does not say so ("Department Head"). onBack: to that course, or the list they were opened from. */
export function StaffPanel({ person: p, teaches, onBack, onClose }: { person: Person; teaches: boolean; onBack?: () => void; onClose: () => void }) {
  useLooked(personCard(p));
  const [file, setFile] = useState<StaffFile | null>(null);
  useEffect(() => void loadStaff().then(setFile), []);
  const show = (o: NonNullable<Person["offices"]>[number]) => {
    const room = roomOf(o);
    room ? actions.pickRoom(room) : actions.selectBuilding(o.building);
  };
  const [job, ...roles] = p.jobs, [office] = p.offices ?? [], contact = office ? "Office and contact" : "Contact";
  const short = office ? p.offices!.map(officeText).join(" and ") : p.email;
  return (
    <VStack gap={4}>
      <VStack gap={3} data-peek="open">
        <VStack gap={0}>
          <Header title={p.name} sub={job.title} share={cardQuery({ card: "person", id: personId(p) })} back={onBack} onClose={onClose} />
          {job.unit && <Text color="secondary">{job.unit}</Text>}
        </VStack>
        <ActionRow actions={[
          office && { label: "Show on map", icon: MapPin, hint: `Show ${officeText(office)} on the map`, onClick: () => show(office) },
          !!p.email && { label: "Email", icon: Mail, href: `mailto:${p.email}` },
          !!p.phone && { label: "Call", icon: Phone, href: `tel:+1-${p.phone}` },
          (teaches || isTeacher(p)) && { label: "Rate My Prof", icon: Star, hint: "Search Rate My Professors", href: rateUrl(plainName(p)) },
        ]} />
      </VStack>
      <CollapsibleGroup hasDividers density={size === "lg" ? "spacious" : "balanced"}>
        <Fold value="contact" icon={Contact} title={contact} hint={short && fits(contact, short) ? short : undefined}>
          <VStack gap={2} paddingBlock={2}>
            {p.offices?.map((o) => (
              <Row key={officeText(o)} icon={MapPin}>
                <Link href={`?${new URLSearchParams(o.room ? { place: officeText(o) } : { b: o.building })}`} onClick={(e) => (e.preventDefault(), show(o))}>{`Office ${o.room ? officeText(o) : `in ${ui.get().buildings.find((b) => b.id === o.building)?.name ?? o.building}`}`}</Link>
                {!o.room && <Text color="secondary">The room is not on our plans.</Text>}
              </Row>
            ))}
            {!office && <Row icon={MapPin}><Text color="secondary">No office known on our map.</Text></Row>}
            {p.email && <Row icon={Mail}><Link href={`mailto:${p.email}`}>{p.email}</Link></Row>}
            {p.phone && <Row icon={Phone}><Link href={`tel:+1-${p.phone}`}>{p.phone}</Link></Row>}
            <Row icon={Contact}><Link href={p.url} isExternalLink>Page in the staff directory</Link></Row>
          </VStack>
        </Fold>
        {roles.length > 0 && (
          <Fold value="roles" icon={BriefcaseBusiness} title="Other roles" hint={firstOf("Other roles", roles.map((j) => j.title))}>
            <VStack gap={2} paddingBlock={2}>
              {roles.map((j, i) => <VStack key={i} gap={0}><Text>{j.title}</Text>{j.unit && <Text type="supporting">{j.unit}</Text>}</VStack>)}
            </VStack>
          </Fold>
        )}
        {file && <Sources list={staffSources(file, p)} />}
      </CollapsibleGroup>
    </VStack>
  );
}
