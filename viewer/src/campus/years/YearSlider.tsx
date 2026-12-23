// The time machine in the overlay: the card that says which past year the map shows, with the slider that changes it. Opened by a tile under the map modes (../modes/MapModePicker.tsx).
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { HStack } from "@astryxdesign/core/HStack";
import { Slider } from "@astryxdesign/core/Slider";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { History } from "lucide-react";
import { YearFigures } from "../../findings/YearFigures";
import { useYearSeen } from "../../map/places/parking/LotSeen";
import { Fold } from "../../ui/card/Fold";
import { size } from "../../ui/Header";
import type { UIState } from "../../ui/store";
import { setYear, THIS_YEAR } from "./past";
import { carCount, FIRST_YEAR, photoOf, undatedCount, yearLine } from "./years";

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

export function YearNote({ s, year }: { s: UIState; year: number }) {
  return (
    <Card elevation="med" padding={3} className="ui-status">
      <VStack gap={2}>
        <HStack gap={2} vAlign="center">
          <StackItem size="fill"><Text weight="semibold" hasTabularNumbers>{`Campus in ${year}`}</Text></StackItem>
          <StackItem className="ui-tap"><Button size={size} label="Back to today" onClick={() => pastYears(false)} /></StackItem>
        </HStack>
        {/* ends last year: today would take this card away under the finger */}
        <StackItem className="ui-tap">
          <Slider label="Year" isLabelHidden min={FIRST_YEAR} max={THIS_YEAR - 1} value={year} onChange={(y: number) => void setYear(y)} valueDisplay="none" width="100%" />
        </StackItem>
        <Text>{s.facts ? yearLine(year, s.facts, s.buildings) : "The completion dates did not load, so every building is shown."}</Text>
        <Fold defaultIsOpen={false} icon={History} hue="cyan" title={`More about ${year}`} hint="Students, parked cars, what is not as it was">
          <VStack gap={2} paddingBlockStart={1}>
            <Cars s={s} year={year} />
            <YearFigures year={year} />
            <Text type="supporting" color="secondary">
              Only which buildings stand, the counted cars and any figures above are that year’s. Ground, trees, roads and the look of buildings are today’s. Demolished buildings, moving traffic and the satellite photo are left out.
              {s.facts && ` ${undatedCount(s.facts, s.buildings)} buildings and the residences have no known year and always show.`}
            </Text>
          </VStack>
        </Fold>
      </VStack>
    </Card>
  );
}
