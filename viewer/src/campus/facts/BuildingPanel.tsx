// The picked building's panel: today's hours first (what a person at the door needs), then where it is, what is
// inside, when it was built and its Facilities page. On phones the sheet opens at its full height (BottomSheet has no
// way to open folded), so the panel starts short there, hours only, and the rest waits behind one button: the map and
// the floor switcher stay in view. Dragged down, the sheet folds to the header and the first line ([data-peek], ui/App.tsx).
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { ChevronDown, Clock, MapPin, SquareParking } from "lucide-react";
import { useState } from "react";
import { Header, size } from "../../ui/Header";
import { actions, type UIState } from "../../ui/store";
import { campusClock, todayLines } from "./hours";

const PEEK = { "data-peek": true };

/** narrow: the phone sheet. Key it by building, so each one starts short again. */
export function BuildingPanel({ b, facts, narrow, onPark }: { b: NonNullable<UIState["building"]>; facts: UIState["facts"]; narrow: boolean; onPark?: () => void }) {
  const f = facts?.buildings[b.id];
  const [more, setMore] = useState(false);
  const all = !narrow || more;
  const { day, min } = campusClock();
  const hours = f?.hours ? todayLines(f.hours, day, min) : [];
  const built = [f?.completion && `${f.completion.label}: ${f.completion.dates.join("; ")}`, f?.architect?.length && `Architect: ${f.architect.join("; ")}`].filter(Boolean) as string[];
  return (
    <VStack gap={3}>
      <Header title={b.name} sub={`${b.id} · ${b.floors.length} ${b.floors.length === 1 ? "floor" : "floors"}`} onClose={() => actions.selectBuilding(null)} />
      {onPark && <HStack><Button size={size} label="Parking" icon={<SquareParking size={16} />} onClick={onPark} /></HStack>}
      {hours.length > 0 && (
        <HStack gap={2} vAlign="start">
          <Clock size={16} aria-hidden className="ui-fact-icon" />
          <StackItem size="fill">
            <VStack gap={0.5}>
              {hours.map((h, i) => (
                <Text key={i} hasTabularNumbers {...(i ? {} : PEEK)}>
                  {h.door && <Text color="secondary">{`${h.door}: `}</Text>}
                  <Text weight="semibold">{h.text}</Text>
                  {h.open !== null && h.text.startsWith("Open") && <Text color="secondary">{h.open ? " · Open now" : " · Closed now"}</Text>}
                </Text>
              ))}
              {all && <Text type="supporting" color="secondary">{`Regular hours, Campus Security list${facts?.hoursUpdated ? ` · ${facts.hoursUpdated}` : ""} · Holidays differ`}</Text>}
            </VStack>
          </StackItem>
        </HStack>
      )}
      {!all && (f?.address || f?.url) && <Button size={size} label="Address, what’s inside and more" icon={<ChevronDown size={16} />} onClick={() => setMore(true)} />}
      {all && f?.address && (
        <HStack gap={2} vAlign="start">
          <MapPin size={16} aria-hidden className="ui-fact-icon" />
          <StackItem size="fill"><Text {...(hours.length ? {} : PEEK)}>{f.address}{f.number && <Text color="secondary">{` · Building number ${f.number}`}</Text>}</Text></StackItem>
        </HStack>
      )}
      {all && !!f?.inside?.length && (
        <VStack gap={1}>
          <Text weight="semibold">What’s inside</Text>
          <List density="compact">{f.inside.map((u) => <ListItem key={u} label={u} />)}</List>
        </VStack>
      )}
      {all && built.length > 0 && <VStack gap={0.5}>{built.map((t) => <Text key={t} color="secondary">{t}</Text>)}</VStack>}
      {all && f?.url && (
        <VStack gap={0.5}>
          <Link href={f.url} isExternalLink>University of Calgary Facilities page</Link>
          {f.guessed && <Text type="supporting" color="secondary">Matched to this building by name.</Text>}
        </VStack>
      )}
      <Text color="secondary">Pick a floor on the right, or tap a room number.</Text>
    </VStack>
  );
}
