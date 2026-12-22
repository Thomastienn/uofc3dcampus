// Building and floor details. A phone sheet opens down to the hours; folded it keeps the title and actions in view.
import { Button } from "@astryxdesign/core/Button";
import { Collapsible, CollapsibleGroup } from "@astryxdesign/core/Collapsible";
import { Divider } from "@astryxdesign/core/Divider";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { MetadataList, MetadataListItem } from "@astryxdesign/core/MetadataList";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { DoorOpen, MapPin, Navigation, SquareParking } from "lucide-react";
import { ClassesHere, useClasses } from "../../courses/ClassesHere";
import type { CourseRef } from "../../courses/courses";
import { LibraryBody, said, useLibraryHours } from "../../libraryhours/LibraryToday";
import { BUILDINGS, INSIDE, isLibrary } from "../../libraryhours/map";
import { libraryOf, liveRow, type Live } from "../../libraryhours/place";
import { unitAt } from "../../libraryhours/state";
import { MAIN } from "../sites";
import { AwardList } from "../../findings/AwardList";
import { FindingGroups } from "../../findings/FindingGroups";
import { foundSources } from "../../findings/found";
import { inHand, useFound } from "../../findings/useFound";
import { Header, size } from "../../ui/Header";
import { OccupancySection, useUsual } from "../../occupancy/OccupancySection";
import { usualSource } from "../../occupancy/usual";
import { actions, ui, type RoomRef, type UIState } from "../../ui/store";
import type { BuildingFacts } from "./facts";
import { BuildingHours } from "./BuildingHours";
import { stateAt } from "./hours/closed";
import { openSay } from "./hours/dining";
import { campusIso } from "./hours/hours";
import { routeClock } from "./hours/spotHours";
import { buildingAbout, buildingAccess, osmRow, type OsmFact } from "./osmFacts";
import { GUESSED_STAIRS, hoursRow } from "./placeSources";
import { Sources } from "./Sources";
import { readOn, type FactSource } from "./sources";

/** Whether study space was last left open or closed; open until someone closes it. */
const SPACE_KEY = "study-space";
/** The sources behind f, each only when f has something from it. */
function sourcesOf(facts: NonNullable<UIState["facts"]>, f: BuildingFacts, live?: Live): FactSource[] {
  const hours = f.hours && hoursRow(facts), page = f.url && facts.credits.find((c) => c.what !== "Building hours");
  return [
    ...(live ? [liveRow(live, `The library’s “${live.name}” is the hours of this whole building, matched by name.`)] : []),
    ...(hours ? [live ? { ...hours, what: "Campus Security hours" } : hours] : []),
    ...(page ? [{ what: "Address, what’s inside and history", kind: "fact" as const, source: page.source, url: f.url!, date: readOn(facts.fetched) }] : []),
  ];
}
const lines = (xs: string[]) => xs.map((x) => <Text key={x} display="block">{x}</Text>);

interface Props {
  b: NonNullable<UIState["building"]>;
  facts: UIState["facts"];
  narrow: boolean;
  onDirections?: () => void;
  onPark?: () => void;
  /** Directions to a library area with space. */
  onFind: (to: RoomRef) => void;
  onCourse: (c: CourseRef) => void;
}

/** Key by building so the other sections close on the next pick. */
export function BuildingPanel({ b, facts, narrow, onDirections, onPark, onFind, onCourse }: Props) {
  const f = facts?.buildings[b.id];
  const { canExplore, drone, campus, floor } = ui.get();
  const explore = canExplore && campus === MAIN && !drone;
  const selected = b.floors.find(x => x.id === floor);
  const share = new URLSearchParams({ b: b.id });
  if (selected) share.set("floor", selected.id);
  const count = `${b.floors.length} ${b.floors.length === 1 ? "floor" : "floors"}`;
  const sub = selected ? `${b.id} · Floor ${selected.level} · ${count}` : `${b.id} · ${count}`;
  const at = routeClock(), door = stateAt(f?.hours, at);
  // the library's own hours win for today while they are in; Campus Security's stay in the fold
  const library = libraryOf(useLibraryHours(isLibrary({ building: b.id })), { building: b.id }), mine = library && unitAt(library.unit, at);
  const lib = library && mine && mine.state !== "unknown" ? { ...library, state: mine } : undefined, state = lib?.state ?? door;
  const listed = facts?.hoursUpdated?.replace("Updated ", "");
  const classes = useClasses(b.id, at);
  const about = !!(f?.number || f?.completion || f?.architect?.length || f?.contractor?.length || f?.url || buildingAbout(ui.get().osm?.buildings[b.id]?.tags).length);
  const { osm } = ui.get(), access = buildingAccess(osm, b.id), own = osm?.buildings[b.id], mapped = buildingAbout(own?.tags);
  // on a day it is closed, past weeks say nothing of now
  const kept = useUsual(b.id === "TFDL"), usually = state.state === "closed" ? null : kept;
  const found = useFound(b.id);
  const sources = [
    ...(facts && f ? sourcesOf(facts, f, lib?.live) : []),
    ...(usually ? [usualSource(usually)] : []),
    ...(classes ? [classes.source] : []),
    ...(access.from.length ? [osmRow(access.from, "Accessibility", "fact", "Only what volunteers have mapped: there may be more.")] : []),
    ...(mapped.length ? [osmRow([own as OsmFact], mapped.map(([label]) => label).join(", "))] : []),
    ...((selected ? [selected] : b.floors).some((x) => x.guessedStairs) ? [GUESSED_STAIRS] : []),
    ...foundSources(inHand(found), [b.id]),
  ];
  const today = lib?.unit.days.find((d) => d.date === campusIso(at).slice(0, 10));
  return (
    <VStack gap={3}>
      <VStack gap={3} data-peek={f?.hours?.length ? true : "open"}>
        <Header title={b.name} sub={sub} share={`?${share}`} onClose={() => actions.selectBuilding(null)} />
        {(onDirections || onPark || explore) && <HStack gap={narrow ? 1 : 2} wrap="wrap">
          {onDirections && <Button size={size} label="Directions" variant="primary" icon={<Navigation size={16} />} onClick={onDirections} />}
          {explore && <Button size={size} label="Visit inside" variant={onDirections ? "secondary" : "primary"} icon={<DoorOpen size={16} />}
            tooltip={selected ? `Walk floor ${selected.level} in 3D` : "Walk inside in 3D"} onClick={() => actions.setExplore(true)} />}
          {onPark && (explore && onDirections
            ? <IconButton size={size} label="Parking" tooltip="Find parking" icon={<SquareParking size={18} />} onClick={onPark} />
            : <Button size={size} label="Parking" icon={<SquareParking size={16} />} onClick={onPark} />)}
        </HStack>}
      </VStack>
      {!!f?.hours?.length && <VStack data-peek="open"><BuildingHours rows={f.hours} state={door} at={at} listed={listed}
        lib={lib && { state: lib.state, line: today ? `Library hours today ${lib.state.say ?? said(today)}` : "Library hours", body: <LibraryBody to={{ building: b.id }} at={at} /> }} /></VStack>}
      {f?.address && (
        <HStack gap={2} vAlign="start">
          <MapPin size={18} aria-hidden className="ui-fact-icon" />
          <StackItem size="fill"><VStack gap={0.5}>{lines(f.address.split(/, (?=[A-Z]{2,4} \d)/))}</VStack></StackItem>
        </HStack>
      )}
      {(b.id === "TFDL" || !!f?.inside?.length || about || !!sources.length || found === "failed") && (
        <>
          <Divider />
          <CollapsibleGroup hasDividers density={narrow ? "spacious" : "balanced"}>
            {b.id === "TFDL" && (
              <Collapsible defaultIsOpen={localStorage.getItem(SPACE_KEY) !== "closed"}
                onOpenChange={(open) => localStorage.setItem(SPACE_KEY, open ? "open" : "closed")} trigger={<Text weight="semibold">Study space availability</Text>}>
                <OccupancySection b={b} closed={state.state === "closed"} usually={usually} onFind={onFind} />
              </Collapsible>
            )}
            {classes && <ClassesHere classes={classes} onCourse={onCourse} />}
            {!!f?.inside?.length && (
              <Collapsible value="inside" trigger={<Text weight="semibold">What’s inside</Text>}>
                <List density="compact" edge="flush">{f.inside.map((u) => {
                  const unit = b.id in BUILDINGS && INSIDE[u] !== undefined ? library?.kids.find((k) => k.lid === INSIDE[u]) : undefined, s = unit && unitAt(unit, at);
                  const say = s && (openSay(s, at) ?? s.note);
                  return <ListItem key={u} label={u} endContent={say ? <Text type="supporting" hasTabularNumbers>{say}</Text> : undefined} />;
                })}</List>
              </Collapsible>
            )}
            {!!access.lines.length && (
              <Collapsible value="access" trigger={<Text weight="semibold">Accessibility</Text>}>
                <VStack gap={1} paddingBlock={2}>{lines(access.lines)}</VStack>
              </Collapsible>
            )}
            {about && (
              <Collapsible value="about" trigger={<Text weight="semibold">About this building</Text>}>
                <VStack gap={3} paddingBlock={2}>
                  <MetadataList label={{ position: "top" }}>
                    {f?.number && <MetadataListItem label="Building number">{f.number}</MetadataListItem>}
                    {f?.completion && <MetadataListItem label={f.completion.label}>{lines(f.completion.dates)}</MetadataListItem>}
                    {!!f?.architect?.length && <MetadataListItem label="Architect">{lines(f.architect)}</MetadataListItem>}
                    {!!f?.contractor?.length && <MetadataListItem label="Contractor">{lines(f.contractor)}</MetadataListItem>}
                    {mapped.map(([label, value]) => <MetadataListItem key={label} label={label}>{value}</MetadataListItem>)}
                  </MetadataList>
                  {f?.url && (
                    <VStack gap={0.5}>
                      <Link href={f.url} isExternalLink>Facilities page</Link>
                      {f.guessed && <Text type="supporting">Matched to this building by name.</Text>}
                    </VStack>
                  )}
                </VStack>
              </Collapsible>
            )}
            <FindingGroups found={found} place={b.id} />
            <AwardList found={inHand(found) ?? null} building />
            <Sources list={sources} />
          </CollapsibleGroup>
        </>
      )}
      <Text type="supporting">{selected ? "Select a room number to see its details." : "Choose a floor on the right to see rooms."}</Text>
    </VStack>
  );
}
