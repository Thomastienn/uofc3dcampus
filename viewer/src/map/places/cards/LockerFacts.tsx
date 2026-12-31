// What a locker bank's card says: what it holds, who for, the price, the offer while the Students' Union prints one, and how to rent.
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { ExternalLink, KeyRound, ScrollText } from "lucide-react";
import { useEffect, useState } from "react";
import { campusIso } from "../../../campus/facts/hours/hours";
import { Disc } from "../../../ui/card/Disc";
import { Fold } from "../../../ui/card/Fold";
import type { Spot } from "../../../ui/store";
import { forAll, holds,loadLockers, opensNext, prices, type Lockers } from "./lockers";

/** The file once it is in, for a locker bank; null for any other place. */
export function useLockers(place: Spot): Lockers | null {
  const [file, setFile] = useState<Lockers | null>(null), asked = "kind" in place && place.kind === "locker";
  useEffect(() => { if (asked) loadLockers().then(setFile, (e) => console.warn("no lockers.json", e)); }, [asked]);
  return asked ? file : null;
}
const bankOf = (file: Lockers | null, place: Spot) => file?.banks.find((b) => "kind" in place && b.id === place.placeId);

export function LockerFacts({ place }: { place: Spot }) {
  const file = useLockers(place), bank = bankOf(file, place);
  if (!file || !bank) return null;
  const { rent, credits } = file, page = credits.find((c) => c.what === "Locker prices, dates and rules")!;
  return (
    <VStack gap={3}>
      <VStack gap={0}>
        {holds(bank).map((x) => <Text key={x} weight="semibold" hasTabularNumbers>{x}</Text>)}
        {bank.reserved && <Text>{`Reserved for ${bank.reserved}.`}</Text>}
        <Text type="supporting" color="secondary">The pin is only roughly where they are: look around this floor.</Text>
      </VStack>
      {forAll(bank) ? <VStack gap={0}>
        {rent.offer && <Text weight="semibold">{`Offer on the Students’ Union’s page: “${rent.offer}”`}</Text>}
        {prices(bank, rent.terms).map((x) => <Text key={x} hasTabularNumbers>{x}</Text>)}
        <Text>{`${opensNext(rent.terms, campusIso(new Date()).slice(0, 10))}.`}</Text>
        <Text type="supporting" color="secondary">{`For ${rent.who}, ${rent.each === 1 ? "one" : rent.each} each.`}</Text>
      </VStack> : <Text>The Students’ Union’s page does not say how to get one of these, or the price.</Text>}
      <List edge="flush">
        {forAll(bank) && <ListItem style={{ gap: "var(--spacing-3)" }} label={<Text weight="semibold">Rent one on my.ucalgary.ca</Text>} description="In Student Centre, Locker Reservation" startContent={<Disc icon={KeyRound} hue="teal" />}
          endContent={<ExternalLink size={16} aria-hidden />} href="https://my.ucalgary.ca/" target="_blank" rel="noopener noreferrer" />}
        <ListItem style={{ gap: "var(--spacing-3)" }} label={<Text weight="semibold">Students’ Union lockers page</Text>} description="On su.ucalgary.ca" startContent={<Disc icon={ScrollText} hue="gray" />}
          endContent={<ExternalLink size={16} aria-hidden />} href={page.url} target="_blank" rel="noopener noreferrer" />
      </List>
    </VStack>
  );
}

/** The rules as the page prints them, a closed section of the card. */
export function LockerRules({ place }: { place: Spot }) {
  const file = useLockers(place), bank = bankOf(file, place);
  return file && bank && forAll(bank) && (
    <Fold defaultIsOpen={false} icon={ScrollText} hue="gray" title="Fees and clearing out" hint="As the Students’ Union prints them">
      <VStack gap={2}>
        <List listStyle="disc" density="compact">{file.rent.notes.map((x) => <ListItem key={x} label={<Text>{x}</Text>} />)}</List>
        <Text>{file.rent.cleanOut}</Text>
      </VStack>
    </Fold>
  );
}
