// What a locker bank's card says: what it holds and who for, the price, the offer while the Students' Union prints one, and when renting opens. How to rent is a closed section.
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Banknote, CalendarClock, KeyRound, LockKeyhole } from "lucide-react";
import { useEffect, useState } from "react";
import { campusIso } from "../../../campus/facts/hours/hours";
import { FactRow } from "../../../ui/card/FactRow";
import { Fold } from "../../../ui/card/Fold";
import type { Spot } from "../../../ui/store";
import { forAll, holds, loadLockers, opensNext, prices, type Lockers } from "./lockers";

/** The file once it is in, for a locker bank; null for any other place. */
export function useLockers(place: Spot): Lockers | null {
  const [file, setFile] = useState<Lockers | null>(null), asked = "kind" in place && place.kind === "locker";
  useEffect(() => { if (asked) loadLockers().then(setFile, (e) => console.warn("no lockers.json", e)); }, [asked]);
  return asked ? file : null;
}
const bankOf = (file: Lockers | null, place: Spot) => file?.banks.find((b) => "kind" in place && b.id === place.placeId);

/** Whether this is a locker bank that students can rent from: its card then has the button. */
export function useRent(place: Spot): boolean {
  const bank = bankOf(useLockers(place), place);
  return !!bank && forAll(bank);
}

export function LockerFacts({ place }: { place: Spot }) {
  const file = useLockers(place), bank = bankOf(file, place);
  if (!file || !bank) return null;
  const { offer, terms } = file.rent;
  return (
    <VStack gap={2}>
      <FactRow icon={LockKeyhole}>
        {holds(bank).map((x) => <Text key={x} display="block" weight="semibold" hasTabularNumbers>{x}</Text>)}
        {bank.reserved && <Text display="block">{`Only for ${bank.reserved}`}</Text>}
        <Text display="block" type="supporting" color="secondary">The pin is rough. Look around this floor.</Text>
      </FactRow>
      {forAll(bank) ? <>
        <FactRow icon={Banknote}>
          {prices(bank, terms).map((x) => <Text key={x} display="block" hasTabularNumbers>{x}</Text>)}
          {offer && <Text display="block" type="supporting" color="secondary">{`“${offer}”`}</Text>}
        </FactRow>
        <FactRow icon={CalendarClock}><Text>{opensNext(terms, campusIso(new Date()).slice(0, 10))}</Text></FactRow>
      </> : <Text type="supporting" color="secondary">The Students’ Union does not say how to get one of these, or the price.</Text>}
    </VStack>
  );
}

/** How to rent and the rules, as the page prints them, a closed section of the card that says who may. */
export function LockerRules({ place }: { place: Spot }) {
  const file = useLockers(place), bank = bankOf(file, place);
  if (!file || !bank || !forAll(bank)) return null;
  const { who, each, how, notes, cleanOut } = file.rent;
  return (
    <Fold value="rent" icon={KeyRound} title="How to rent" hint={who.replace(/^current /, "").replace(/^./, (c) => c.toUpperCase())}>
      <VStack gap={2}>
        <Text>{how}</Text>
        <Text>{`For ${who}, ${each === 1 ? "one" : each} each.`}</Text>
        <List listStyle="disc" density="compact">{notes.map((x) => <ListItem key={x} label={<Text>{x}</Text>} />)}</List>
        <Text>{cleanOut}</Text>
      </VStack>
    </Fold>
  );
}
