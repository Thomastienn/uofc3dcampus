// The picked building's panel, in the order a person at the door needs it: today's hours (status first), where it is,
// what is inside, then the building's history folded under "About this building", and where it all comes from under Sources.
// On phones the sheet opens at its full height (BottomSheet has no way to open folded), so the panel starts short
// there, hours only, and the rest waits behind one button: the map and the floor switcher stay in view. Dragged down,
// the sheet folds to the header and the first line ([data-peek], ui/App.tsx).
import { Button } from "@astryxdesign/core/Button";
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { Divider } from "@astryxdesign/core/Divider";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { MetadataList, MetadataListItem } from "@astryxdesign/core/MetadataList";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { ChevronDown, Clock, DoorOpen, Gamepad2, MapPin, SquareParking } from "lucide-react";
import { MAIN } from "../sites";
import { useState } from "react";
import { Header, size } from "../../ui/Header";
import { OccupancySection } from "../../occupancy/OccupancySection";
import { actions, ui, type RoomRef, type UIState } from "../../ui/store";
import type { BuildingFacts } from "./facts";
import { newHours, rowWeek } from "./hours/changed";
import { campusClock, todayLines } from "./hours/hours";
import { NewHours } from "./hours/NewHours";
import { hoursRow } from "./placeSources";
import { Sources } from "./Sources";
import { isOld, LIMIT, readOn, type FactSource } from "./sources";

const PEEK = { "data-peek": true };
/** The sources behind f, each only when f has something from it. */
function sourcesOf(facts: NonNullable<UIState["facts"]>, f: BuildingFacts): FactSource[] {
  const hours = f.hours && hoursRow(facts), page = f.url && facts.credits.find((c) => c.what !== "Building hours");
  return [
    ...(hours ? [hours] : []),
    ...(page ? [{ what: "Address, what’s inside and history", kind: "fact" as const, source: page.source, url: f.url!, date: readOn(facts.fetched) }] : []),
  ];
}
const lines = (xs: string[]) => xs.map((x) => <Text key={x} display="block">{x}</Text>);

/** narrow: the phone sheet. Key it by building, so each one starts short again. onFind: directions to a library area with space. */
export function BuildingPanel({ b, facts, narrow, onPark, onFind }: { b: NonNullable<UIState["building"]>; facts: UIState["facts"]; narrow: boolean; onPark?: () => void; onFind: (to: RoomRef) => void }) {
  const f = facts?.buildings[b.id];
  const visit = b.id === "TFDL" || b.id === "MSC" || b.id === "ENG" ? b.id : null;
  const { canExplore, drone, campus } = ui.get();
  const explore = canExplore && campus === MAIN && !drone;
  const [more, setMore] = useState(false);
  const all = !narrow || more;
  const { day, min } = campusClock();
  const hours = f?.hours ? todayLines(f.hours, day, min) : [];
  const changes = (f?.hours ?? []).flatMap((r) => {
    const c = r.changed && newHours(r.changed.date, rowWeek(r), rowWeek(r.changed.was));
    return c ? [{ ...c, door: r.door }] : [];
  });
  /** The month of the hours list, "April 2026". */
  const listed = facts?.hoursUpdated?.replace("Updated ", "");
  const about = !!(f?.number || f?.completion || f?.architect?.length || f?.contractor?.length || f?.url);
  return (
    <VStack gap={3}>
      <Header title={b.name} sub={`${b.id} · ${b.floors.length} ${b.floors.length === 1 ? "floor" : "floors"}`} onClose={() => actions.selectBuilding(null)} />
      {(onPark || (explore && (visit || narrow))) && <HStack gap={2} wrap="wrap">
        {onPark && <Button size={size} label="Parking" icon={<SquareParking size={16} />} onClick={onPark} />}
        {visit && explore && <Button size={size} label="Visit inside" icon={<DoorOpen size={16} />}
          tooltip="Walk through a photo-based 3D scene" onClick={() => { actions.setExplore(true); ui.get().explore?.enter(visit); }} />}
        {narrow && explore && !visit && <Button size={size} label="Explore 3D" icon={<Gamepad2 size={16} />} onClick={() => actions.setExplore(true)} />}
      </HStack>}
      {hours.length > 0 && (
        <HStack gap={2} vAlign="start">
          <Clock size={16} aria-hidden className="ui-fact-icon" />
          <StackItem size="fill">
            <VStack gap={0.5}>
              {hours.map((h, i) => (
                <HStack key={i} gap={2} vAlign="center" wrap="wrap">
                  <Text hasTabularNumbers {...(i ? {} : PEEK)}>
                    {h.door && <Text color="secondary">{`${h.door}: `}</Text>}
                    {h.open !== null && h.text.startsWith("Open")
                      ? <><Text weight="semibold">{h.open ? "Open now" : "Closed now"}</Text><Text color="secondary">{` · ${h.text.replace("Open today", "Today")}`}</Text></>
                      : <Text weight="semibold">{h.text}</Text>}
                  </Text>
                  {i === 0 && <NewHours changes={changes} />}
                </HStack>
              ))}
              {all && <Text type="supporting">{listed && isOld(listed, LIMIT.hours) ? `Hours from ${listed}. Holidays may differ` : "Holidays may differ"}</Text>}
            </VStack>
          </StackItem>
        </HStack>
      )}
      {b.id === "TFDL" && <OccupancySection b={b} closed={hours[0]?.open === false} onFind={onFind} />}
      {all && f?.address && (
        <HStack gap={2} vAlign="start">
          <MapPin size={16} aria-hidden className="ui-fact-icon" />
          {/* blocks print as "KNA 121 …, KNB 376 …": one line each */}
          <StackItem size="fill"><VStack gap={0.5} {...(hours.length ? {} : PEEK)}>{lines(f.address.split(/, (?=[A-Z]{2,4} \d)/))}</VStack></StackItem>
        </HStack>
      )}
      {!all && (f?.address || f?.url) && <Button size={size} label="Address, what’s inside and more" icon={<ChevronDown size={16} />} onClick={() => setMore(true)} />}
      {all && !!f?.inside?.length && (
        <>
          <Divider />
          <VStack gap={1}>
            <Text weight="semibold">What’s inside</Text>
            <List density="compact" edge="flush">{f.inside.map((u) => <ListItem key={u} label={u} />)}</List>
          </VStack>
        </>
      )}
      {all && about && (
        <>
          <Divider />
          <Collapsible defaultIsOpen={false} trigger={<Text weight="semibold">About this building</Text>}>
            <VStack gap={3} paddingBlock={2}>
              <MetadataList label={{ position: "top" }}>
                {f?.number && <MetadataListItem label="Building number">{f.number}</MetadataListItem>}
                {f?.completion && <MetadataListItem label={f.completion.label}>{lines(f.completion.dates)}</MetadataListItem>}
                {!!f?.architect?.length && <MetadataListItem label="Architect">{lines(f.architect)}</MetadataListItem>}
                {!!f?.contractor?.length && <MetadataListItem label="Contractor">{lines(f.contractor)}</MetadataListItem>}
              </MetadataList>
              {f?.url && (
                <VStack gap={0.5}>
                  <Link href={f.url} isExternalLink>Facilities page</Link>
                  {f.guessed && <Text type="supporting">Matched to this building by name.</Text>}
                </VStack>
              )}
            </VStack>
          </Collapsible>
        </>
      )}
      {all && facts && f && <Sources list={sourcesOf(facts, f)} />}
      <Text type="supporting">Pick a floor on the right, or tap a room number.</Text>
    </VStack>
  );
}
