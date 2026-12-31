// What a locker bank's card says: each size it holds, drawn, with its price, who they are for, the offer while the Students' Union prints one, and when renting opens. How to rent is a closed section.
import { HStack } from "@astryxdesign/core/HStack";
import { List, ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { VStack } from "@astryxdesign/core/VStack";
import { Banknote, CalendarClock, KeyRound, LockKeyhole, MapPin, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { campusIso } from "../../../campus/facts/hours/hours";
import { FactRow } from "../../../ui/card/FactRow";
import { Fold } from "../../../ui/card/Fold";
import type { Spot } from "../../../ui/store";
import { forAll, holds, loadLockers, opensNext, price, type Lockers } from "./lockers";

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

/** A column of lockers as it stands, split into its doors, one filled: how big one of them is. */
function Doors({ n }: { n: number }) {
  const h = 42 / n;
  return (
    <svg width={18} height={44} viewBox="0 0 18 44" aria-hidden style={{ flex: "none", stroke: "var(--color-icon-teal)", strokeWidth: 1.25 }}>
      {Array.from({ length: n }, (_, i) => <g key={i}>
        <rect x={2} y={1 + i * h} width={14} height={h} rx={1} style={{ fill: i ? "var(--color-background-card)" : "var(--color-icon-teal)" }} />
        <path d={`M13 ${1 + (i + 0.5) * h - 1.5}v3`} style={i ? undefined : { stroke: "var(--color-background-card)" }} />
      </g>)}
    </svg>
  );
}

export function LockerFacts({ place }: { place: Spot }) {
  const file = useLockers(place), bank = bankOf(file, place);
  if (!file || !bank) return null;
  const { offer, terms } = file.rent, rows = holds(bank), isOpen = forAll(bank), noSize = rows.some((r) => !r.size);
  return (
    <VStack gap={3}>
      {rows.map(({ say, doors, size }) => (
        <HStack key={say} gap={2} vAlign="center">
          {doors ? <Doors n={doors} /> : <LockKeyhole size={18} aria-hidden className="ui-fact-icon" />}
          <VStack gap={0}>
            <Text weight="semibold" hasTabularNumbers>{say}{doors && doors > 1 && <VisuallyHidden>{`, ${doors}-tier`}</VisuallyHidden>}</Text>
            {isOpen && size && <Text hasTabularNumbers>{price(size, terms)}</Text>}
          </VStack>
        </HStack>
      ))}
      {bank.reserved && <FactRow icon={Users}><Text>{`Only for ${bank.reserved}`}</Text></FactRow>}
      {isOpen && (noSize || offer) && <FactRow icon={Banknote}>
        {noSize && (["large", "small"] as const).map((s) => <Text key={s} display="block" hasTabularNumbers>{`${s === "small" ? "Small" : "Large"}: ${price(s, terms)}`}</Text>)}
        {offer && <Text display="block" type="supporting" color="secondary">{`“${offer}”`}</Text>}
      </FactRow>}
      {isOpen && <FactRow icon={CalendarClock}><Text>{opensNext(terms, campusIso(new Date()).slice(0, 10))}</Text></FactRow>}
      <FactRow icon={MapPin}><Text color="secondary">The pin is rough. Look around this floor.</Text></FactRow>
      {!isOpen && <Text type="supporting" color="secondary">The Students’ Union does not say how to get one of these, or the price.</Text>}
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
