// Building and floor details. A phone sheet opens down to the hours; folded it keeps the title and actions in view.
import { CollapsibleGroup } from "@astryxdesign/core/Collapsible";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { MetadataList, MetadataListItem } from "@astryxdesign/core/MetadataList";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Accessibility, Building2, Footprints, Info, LampDesk, MapPin, Navigation, Printer, SquareParking } from "lucide-react";
import { useMemo } from "react";
import { ClassesHere, useClasses } from "../../courses/ClassesHere";
import type { CourseRef } from "../../courses/courses";
import { busySource } from "../../courses/pulse/busy";
import { BusyFold, useBusy } from "../../courses/pulse/BusyFold";
import { LibraryBody, useLibraryHours } from "../../libraryhours/LibraryToday";
import { BUILDINGS, INSIDE, isLibrary } from "../../libraryhours/map";
import { libraryOf, liveRow, type Live } from "../../libraryhours/place";
import { unitAt } from "../../libraryhours/state";
import { MAIN } from "../sites";
import { AwardList } from "../../findings/AwardList";
import { FindingGroups } from "../../findings/FindingGroups";
import { foundSources, groupsOf } from "../../findings/found";
import { inHand, useFound } from "../../findings/useFound";
import { NotesFold, useAsked } from "../../notes/NotesFold";
import { ActionRow } from "../../ui/card/ActionRow";
import { Fold } from "../../ui/card/Fold";
import { Header } from "../../ui/Header";
import { OccupancySection, useUsual } from "../../occupancy/OccupancySection";
import { usualSource } from "../../occupancy/usual";
import { actions, buildingOf, isSpot, spotName, ui, type UIState } from "../../ui/store";
import type { BuildingFacts } from "./facts";
import { BuildingHours } from "./BuildingHours";
import { firstOf, fit, MORE } from "./hints";
import { stateAt } from "./hours/closed";
import { openSay } from "./hours/dining";
import { routeClock } from "./hours/spotHours";
import { buildingAbout, buildingAccess, osmRow, type OsmFact } from "./osmFacts";
import { lower } from "./roomFacts";
import { GUESSED_RAMPS, GUESSED_STAIRS, hoursRow } from "./placeSources";
import { useGuessedRamps } from "./guessedRamps";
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

/** Between the addresses of a page about two blocks: "KNA 121 University Court NW, KNB 376 ...". */
const BLOCKS = /, (?=[A-Z]{2,4} \d)/;

/** The building's own record: its address, dates, who built it, and what OSM maps of it. */
const About = ({ f, mapped }: { f?: BuildingFacts; mapped: [string, string][] }) => (
  <VStack gap={2}>
    <MetadataList label={{ position: "start", width: "44%" }}>
      {f?.address && <MetadataListItem label="Address">{lines(f.address.split(BLOCKS))}</MetadataListItem>}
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
);

interface Props {
  b: NonNullable<UIState["building"]>;
  facts: UIState["facts"];
  narrow: boolean;
  onDirections?: () => void;
  onPark?: () => void;
  /** Its directions sheet, for guests (route/sheet/). */
  onSheet: () => void;
  onCourse: (c: CourseRef) => void;
  /** To the card it was opened from. */
  onReturn?: () => void;
}

/** Key by building so the other sections close on the next pick. */
export function BuildingPanel({ b, facts, narrow, onDirections, onPark, onSheet, onCourse, onReturn }: Props) {
  const f = facts?.buildings[b.id];
  const { canExplore, drone, campus, floor } = ui.get();
  const explore = canExplore && campus === MAIN && !drone;
  const selected = b.floors.find(x => x.id === floor);
  const share = new URLSearchParams({ b: b.id });
  if (selected) share.set("floor", selected.id);
  const sub = `${b.id} · ${selected ? `Floor ${selected.level}` : `${b.floors.length} ${b.floors.length === 1 ? "floor" : "floors"}`}`;
  const at = routeClock(), door = stateAt(f?.hours, at);
  // the library's own hours win for today while they are in; Campus Security's stay in the fold
  const library = libraryOf(useLibraryHours(isLibrary({ building: b.id })), { building: b.id }), mine = library && unitAt(library.unit, at);
  const lib = library && mine && mine.state !== "unknown" ? { ...library, state: mine } : undefined, state = lib?.state ?? door;
  const listed = facts?.hoursUpdated?.replace("Updated ", "");
  const classes = useClasses(b.id, at), busy = useBusy(b.id);
  const about = !!(f?.address || f?.number || f?.completion || f?.architect?.length || f?.contractor?.length || f?.url || buildingAbout(ui.get().osm?.buildings[b.id]?.tags).length);
  const { osm } = ui.get(), access = buildingAccess(osm, b.id), own = osm?.buildings[b.id], mapped = buildingAbout(own?.tags);
  // on a day it is closed, past weeks say nothing of now
  const kept = useUsual(b.id === "TFDL"), usually = state.state === "closed" ? null : kept;
  const found = useFound(b.id), groups = groupsOf(inHand(found), b.id), ramps = useGuessedRamps((selected ? [selected] : b.floors).map((x) => x.id));
  // credits: the places come in after the building, each file with its own
  const mappedInside = useMemo(() => new Map(f?.inside?.map((u) => [u, actions.search(u, true).filter(isSpot).find((s) => buildingOf(s) === b.id && spotName(s) === u)])), [b.id, f, ui.get().credits]);
  const sources = [
    ...(facts && f ? sourcesOf(facts, f, lib?.live) : []),
    ...(usually ? [usualSource(usually)] : []),
    ...(classes ? [classes.source] : []),
    ...(busy ? [busySource(busy.file, b.id)] : []),
    ...(access.from.length ? [osmRow(access.from, "Accessibility", "fact", "Only what volunteers have mapped: there may be more.")] : []),
    ...(mapped.length ? [osmRow([own as OsmFact], mapped.map(([label]) => label).join(", "))] : []),
    ...((selected ? [selected] : b.floors).some((x) => x.guessedStairs) ? [GUESSED_STAIRS] : []),
    ...(selected ? [selected] : b.floors).flatMap((x) => x.credits ?? []).map((c) => ({ ...c, date: readOn(c.date) })),
    ...(ramps ? [GUESSED_RAMPS] : []),
    ...foundSources(inHand(found), [b.id]),
  ];
  const density = narrow ? "spacious" : "balanced", asked = useAsked(b);
  return (
    <VStack gap={3}>
      <VStack gap={3} data-peek={f?.hours?.length ? true : "open"}>
        <Header title={b.name} sub={sub} share={`?${share}`} back={onReturn} onClose={() => actions.selectBuilding(null)} more={[{ label: "Print directions", icon: Printer, onClick: onSheet }]} />
        <ActionRow actions={[
          onDirections && { label: "Directions", icon: Navigation, onClick: onDirections },
          explore && { label: "Go inside", hint: selected ? `Walk floor ${selected.level} in 3D` : "Walk inside in 3D", icon: Footprints, onClick: () => actions.setExplore(true) },
          onPark && { label: "Parking", hint: "Find parking", icon: SquareParking, onClick: onPark },
        ]} />
      </VStack>
      {asked && <CollapsibleGroup density={density}><NotesFold of={b} /></CollapsibleGroup>}
      {!!f?.hours?.length && <VStack data-peek={asked ? undefined : "open"}><BuildingHours rows={f.hours} state={door} at={at} listed={listed}
        lib={lib && { state: lib.state, body: <LibraryBody to={{ building: b.id }} at={at} /> }} /></VStack>}
      <CollapsibleGroup hasDividers density={density}>
        {b.id === "TFDL" && (
          <Fold defaultIsOpen={localStorage.getItem(SPACE_KEY) !== "closed"} icon={LampDesk} title="Study space"
            onOpenChange={(open) => localStorage.setItem(SPACE_KEY, open ? "open" : "closed")}>
            <OccupancySection b={b} closed={state.state === "closed"} usually={usually} />
          </Fold>
        )}
        {busy && <BusyFold here={busy} />}
        {!!f?.inside?.length && (
          <Fold value="inside" icon={Building2} title="What’s inside" hint={firstOf("What’s inside", f.inside)}>
            <List density="compact" edge="flush">{f.inside.map((u) => {
              const unit = b.id in BUILDINGS && INSIDE[u] !== undefined ? library?.kids.find((k) => k.lid === INSIDE[u]) : undefined, s = unit && unitAt(unit, at);
              const say = s && (openSay(s, at) ?? s.note), place = mappedInside.get(u), level = place && "kind" in place && b.floors.find((x) => x.id === place.floorId)?.level;
              return <ListItem key={u} label={u} description={level && `Floor ${level}`} onClick={place && (() => actions.pickRoom(place))}
                endContent={(say || place) && <HStack gap={2} vAlign="center">{say && <Text type="supporting" hasTabularNumbers>{say}</Text>}{place && <MapPin size={16} aria-hidden className="ui-fold-icon" />}</HStack>} />;
            })}</List>
          </Fold>
        )}
        {classes && <ClassesHere classes={classes} onCourse={onCourse} />}
        {!!access.lines.length && (
          <Fold value="access" icon={Accessibility} title="Accessibility" hint={fit("Accessibility", access.short)}>
            <VStack gap={1}>{lines(access.lines)}</VStack>
          </Fold>
        )}
        {!asked && <NotesFold of={b} />}
        {(about || found === "failed" || !!groups.length) && (
          <Fold value="more" icon={Info} title={MORE} hint={fit(MORE, [...(f?.address ? ["address"] : []), ...(f?.completion ? ["dates"] : []), ...(f?.architect?.length ? ["architect"] : []), ...groups.map((g) => lower(g.title))])}>
            <VStack gap={3}>
              {about && <About f={f} mapped={mapped} />}
              <CollapsibleGroup hasDividers density={density}>
                <FindingGroups found={found} place={b.id} />
                <AwardList found={inHand(found) ?? null} building />
              </CollapsibleGroup>
            </VStack>
          </Fold>
        )}
        <Sources list={sources} />
      </CollapsibleGroup>
    </VStack>
  );
}
