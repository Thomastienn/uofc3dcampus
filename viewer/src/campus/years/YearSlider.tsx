// The time machine in the overlay: the card that says which past year the map shows, with the slider that changes it and the button that plays them all (play.ts). Opened by a tile under the map modes (../modes/MapModePicker.tsx).
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Slider } from "@astryxdesign/core/Slider";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { History, Pause, Play, RotateCcw } from "lucide-react";
import { useSyncExternalStore } from "react";
import { YearFigures } from "../../findings/YearFigures";
import { useYearSeen } from "../../map/places/parking/LotSeen";
import { Fold } from "../../ui/card/Fold";
import { size } from "../../ui/Header";
import type { UIState } from "../../ui/store";
import type { Facts } from "../facts/facts";
import { setYear, THIS_YEAR } from "./past";
import { play } from "./play";
import { carCount, completedIn, FIRST_YEAR, photoOf, stood, undatedCount, yearLine, type Named } from "./years";

/** Past years on, from the first one, or off. */
export const pastYears = (on: boolean) => void setYear(on ? FIRST_YEAR : null);
/** Why past years cannot be shown now, if so. */
export const noPastYears = (s: UIState) => (s.route ? "Close the route to look at past years." : !s.canExplore ? "Loading 3D buildings…" : undefined);

function Cars({ s, year }: { s: UIState; year: number }) {
  const photo = photoOf(s.parking, year), seen = useYearSeen(photo ? year : null);
  if (!s.parking) return <Text>The car counts did not load.</Text>;
  if (!photo) return <Text>{`No aerial photo for ${year}, so no parked cars are shown.`}</Text>;
  return (
    <Text hasTabularNumbers>
      {seen === undefined ? "Loading the car count…" : !seen ? "The car count did not load." : `${carCount(seen).toLocaleString("en-CA")} parked cars counted on the aerial photo`}
      {seen && <Text color="secondary">{` (${photo.why}).`}</Text>}
      {seen && !s.graphics.cars && " Your graphics settings leave them off the map."}
    </Text>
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
  if (s.year === null && !done) return null;
  const year = s.year ?? THIS_YEAR - 1, last = facts && (playing || done) ? lastBuilt(s.year ?? THIS_YEAR, facts, buildings) : year, undated = facts && undatedCount(facts, buildings);
  return (
    <Card elevation="med" padding={3} className="ui-status ui-year">
      <VStack gap={2}>
        <HStack gap={2} vAlign="center">
          <StackItem size="fill"><Text weight="semibold" hasTabularNumbers>{done ? "Campus today" : `Campus in ${year}`}</Text></StackItem>
          <StackItem className="ui-tap"><Button size={size} label={done ? "Close" : "Back to today"} onClick={() => (done ? play.stop() : pastYears(false))} /></StackItem>
        </HStack>
        {/* ends last year: today would take this card away under the finger */}
        <HStack gap={3} vAlign="center">
          <StackItem className="ui-tap">
            <IconButton size={size} variant="primary" isDisabled={!facts} label={playing ? "Pause" : done ? "Replay" : "Play the years up to today"} tooltip={playing ? "Pause" : done ? "Replay" : "Play the years up to today"}
              icon={playing ? <Pause size={18} /> : done ? <RotateCcw size={18} /> : <Play size={18} />} onClick={playing ? play.pause : play.start} />
          </StackItem>
          <StackItem size="fill" className="ui-tap">
            <Slider label="Year" isLabelHidden min={FIRST_YEAR} max={THIS_YEAR - 1} value={year} onChange={(y: number) => void setYear(y)} valueDisplay="none" width="100%" />
          </StackItem>
        </HStack>
        {!facts ? <Text>The completion dates did not load, so every building is shown.</Text>
          : done ? <Text hasTabularNumbers>{`${buildings.filter((b) => stood(b.id, THIS_YEAR, facts, buildings)).length} buildings completed since ${FIRST_YEAR}, the last in ${last}. ${undated} more and the residences have no known year and showed all along.`}</Text>
          : <Text>{yearLine(last, facts, buildings)}</Text>}
        {!playing && !done && <Fold defaultIsOpen={false} icon={History} hue="cyan" title={`More about ${year}`} hint="Students, parked cars, what is not as it was">
          <VStack gap={2} paddingBlockStart={1}>
            <Cars s={s} year={year} />
            <YearFigures year={year} />
            <Text type="supporting" color="secondary">
              Only which buildings stand, the counted cars and any figures above are that year’s. Ground, trees, roads and the look of buildings are today’s. Demolished buildings, moving traffic and the satellite photo are left out.
              {facts && ` ${undated} buildings and the residences have no known year and always show.`}
            </Text>
          </VStack>
        </Fold>}
      </VStack>
    </Card>
  );
}
