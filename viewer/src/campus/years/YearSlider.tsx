// The time machine in the overlay: the card that says which past year the map shows, with the slider that changes it and the button that plays them all (play.ts). Opened by a tile under the map modes (../modes/MapModePicker.tsx).
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { MetadataList, MetadataListItem } from "@astryxdesign/core/MetadataList";
import { Slider } from "@astryxdesign/core/Slider";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { History, Pause, Play, RotateCcw } from "lucide-react";
import { useMemo, useSyncExternalStore, type CSSProperties } from "react";
import { YearFigures } from "../../findings/YearFigures";
import { useYearSeen } from "../../map/places/parking/LotSeen";
import { Fold } from "../../ui/card/Fold";
import { size } from "../../ui/Header";
import type { UIState } from "../../ui/store";
import type { Facts } from "../facts/facts";
import { MORE } from "../facts/hints";
import { readOn } from "../facts/sources";
import { setYear, THIS_YEAR } from "./past";
import { play } from "./play";
import "./years.css";
import { carCount, completedIn, FIRST_YEAR, LATER, perYear, photoOf, tally, yearLine, type Named } from "./years";

/** Past years on, from the first one, or off. */
export const pastYears = (on: boolean) => void setYear(on ? FIRST_YEAR : null);
/** Why past years cannot be shown now, if so. */
export const noPastYears = (s: UIState) => (s.route ? "Close the route to look at past years." : !s.canExplore ? "Loading 3D buildings…" : undefined);

function Cars({ s, year }: { s: UIState; year: number }) {
  const photo = photoOf(s.parking, year), seen = useYearSeen(photo ? year : null);
  if (!s.parking) return "The counts did not load";
  if (!photo) return `None shown: no aerial photo of ${year}`;
  if (!seen) return seen === undefined ? "Loading the count…" : "The count did not load";
  return `${carCount(seen).toLocaleString("en-CA")}, counted on the aerial photo (${photo.why})${s.graphics.cars ? "" : ". Your graphics settings leave them off the map"}`;
}

/** A bar over each year of the slider, as high as many of today's buildings were completed in it; those up to `year` stand on the map. */
function Growth({ year, facts, names }: { year: number; facts: Facts; names: Named[] }) {
  const all = useMemo(() => perYear(THIS_YEAR - 1, facts, names), [facts, names]), most = Math.max(...all);
  return <div className="ui-year-bars" aria-hidden>{all.map((n, i) => <i key={i} data-stood={FIRST_YEAR + i <= year || undefined} style={{ "--share": n / most } as CSSProperties} />)}</div>;
}

/** How the map draws the buildings, and how many of each there are. */
function Key({ year, facts, names }: { year: number; facts: Facts; names: Named[] }) {
  const n = tally(year, facts, names);
  return (
    <HStack gap={3} wrap="wrap">
      {([["stood", "standing"], ["later", "not yet"], ["undated", "undated"]] as const).map(([is, say]) => (
        <HStack key={is} gap={1} vAlign="center"><i className="ui-year-key" data-is={is} aria-hidden /><Text type="supporting" hasTabularNumbers>{`${n[is]} ${say}`}</Text></HStack>
      ))}
    </HStack>
  );
}

/** The last year up to `year` in which something was completed: while the years play, its line stays through the empty ones. */
function lastBuilt(year: number, facts: Facts, names: Named[]) {
  while (year > FIRST_YEAR && !completedIn(year, facts, names).length) year--;
  return year;
}

/** The card while a past year shows, and after the years played up to today, until it is closed. */
export function YearNote({ s }: { s: UIState }) {
  const { status } = useSyncExternalStore(play.subscribe, play.get), done = status === "done", playing = status === "playing", { facts, buildings } = s;
  if (s.year === null && !done && !playing) return null;
  const year = s.year ?? THIS_YEAR, line = facts && !done && yearLine(playing ? lastBuilt(year, facts, buildings) : year, facts, buildings), press = playing ? "Pause" : done ? "Play again" : "Play up to today", Icon = playing ? Pause : done ? RotateCcw : Play;
  return (
    <Card elevation="med" padding={3} className="ui-status ui-year" style={{ "--later": LATER } as CSSProperties}>
      <VStack gap={2}>
        <HStack gap={2} vAlign="center">
          <StackItem size="fill"><Text type="large" weight="semibold" hasTabularNumbers>{done ? "Campus today" : `Campus in ${year}`}</Text></StackItem>
          <StackItem className="ui-tap"><Button size={size} label={done ? "Close" : "Back to today"} onClick={() => (done ? play.stop() : pastYears(false))} /></StackItem>
        </HStack>
        {/* ends last year: today would take this card away under the finger */}
        <HStack gap={3} vAlign="end">
          <StackItem className="ui-tap">
            <IconButton size={size} variant="primary" isDisabled={!facts} label={press} tooltip={press} icon={<Icon size={18} />} onClick={playing ? play.pause : play.start} />
          </StackItem>
          <StackItem size="fill" className="ui-tap">
            {facts && <Growth year={year} facts={facts} names={buildings} />}
            <Slider label="Year" isLabelHidden min={FIRST_YEAR} max={THIS_YEAR - 1} value={Math.min(year, THIS_YEAR - 1)} onChange={(y: number) => void setYear(y)} valueDisplay="none" width="100%" />
          </StackItem>
        </HStack>
        {facts ? !done && <Key year={year} facts={facts} names={buildings} /> : <Text>The completion dates did not load, so every building is shown.</Text>}
        {line && <Text>{line}</Text>}
        {!playing && !done && <Fold defaultIsOpen={false} icon={History} title={MORE} hint="Figures, parked cars, limits">
          <YearFigures year={year} dates={facts && { what: "When each building was completed", kind: "fact", source: facts.credits[0].source, url: facts.credits[0].url, date: readOn(facts.fetched) }}>
            <MetadataList label={{ position: "start", width: "34%" }}>
              <MetadataListItem label="Parked cars"><Cars s={s} year={year} /></MetadataListItem>
              <MetadataListItem label="As today">Ground, trees, roads and how buildings look</MetadataListItem>
              <MetadataListItem label="Left out">Demolished buildings, traffic, the satellite photo</MetadataListItem>
              <MetadataListItem label="Always there">Residences and undated buildings</MetadataListItem>
            </MetadataList>
          </YearFigures>
        </Fold>}
      </VStack>
    </Card>
  );
}
