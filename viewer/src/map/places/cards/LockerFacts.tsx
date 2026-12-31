// What a locker bank's card says, from the Students' Union's page and map (lockers.ts).
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Banknote, KeyRound, LockKeyhole, MapPin, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { campusIso } from "../../../campus/facts/hours/hours";
import { Fact, Fold } from "../../../ui/card/Fold";
import type { Spot } from "../../../ui/store";
import { forAll, holds, loadLockers, opensNext, price, priceRange, type Lockers } from "./lockers";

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

/** A line each for what the bank holds, what one costs, when renting opens next and how it is done, among the card's closed sections. */
export function LockerLines({ place }: { place: Spot }) {
  const file = useLockers(place), bank = bankOf(file, place);
  if (!file || !bank) return null;
  const { offer, terms, who, each, how, notes, cleanOut } = file.rent, rows = holds(bank);
  const sizes = (["small", "large"] as const).filter((s) => rows.some((r) => !r.size || r.size === s)), [term, day] = opensNext(terms, campusIso(new Date()).slice(0, 10));
  return <>
    {rows.map(({ say, doors = 1 }) => <Fact key={say} icon={LockKeyhole} title={say} hint={doors > 1 && `${doors}-tier`} />)}
    {bank.reserved && <Fact icon={Users} title="For" hint={`Only ${bank.reserved}`} />}
    {!forAll(bank) ? <Fact data-peek="open" icon={Banknote} title="Price, and how to get one" hint="Not listed" /> : <>
      <Fold value="price" data-peek="open" icon={Banknote} title="Price" hint={<>{offer && <><span style={{ color: "var(--color-text-green)" }}>Offer on</span> · </>}{priceRange(sizes, terms)}</>}>
        <VStack gap={1}>
          {offer && <Text>{`The Students’ Union’s page says “${offer}”`}</Text>}
          {sizes.map((s) => <Text key={s} hasTabularNumbers>{`${s === "small" ? "Small" : "Large"}: ${price(s, terms)}`}</Text>)}
        </VStack>
      </Fold>
      <Fold value="rent" icon={KeyRound} title="How to rent" hint={who.replace(/^current /, "").replace(/^./, (c) => c.toUpperCase())} sub={`${term} opens ${day}`}>
        <VStack gap={2}>
          <Text>{how}</Text>
          <Text>{`For ${who}, ${each === 1 ? "one" : each} each.`}</Text>
          <List listStyle="disc" density="compact">{notes.map((x) => <ListItem key={x} label={<Text>{x}</Text>} />)}</List>
          <Text>{cleanOut}</Text>
        </VStack>
      </Fold>
    </>}
    <Fact icon={MapPin} title="Exact spot" hint="Somewhere on this floor" />
  </>;
}
