// The time machine in the overlay: the year slider of Settings, and the card that says which year the map shows while it is a past one.
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { HStack } from "@astryxdesign/core/HStack";
import { Slider } from "@astryxdesign/core/Slider";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { YearFigures } from "../../findings/YearFigures";
import { useYearSeen } from "../../map/places/parking/LotSeen";
import { size } from "../../ui/Header";
import type { UIState } from "../../ui/store";
import { setYear, THIS_YEAR } from "./past";
import { carCount, FIRST_YEAR, photoOf, undatedCount, yearLine } from "./years";

const today = () => void setYear(null);

export function YearSlider({ s }: { s: UIState }) {
  const why = s.route ? "Close the route to look at past years." : !s.canExplore ? "Loading 3D buildings…" : undefined;
  return (
    <VStack gap={6} hAlign="stretch">
      <StackItem className="ui-tap">
        <Slider label="Year" description="Shows the buildings completed by then and the cars counted on that year’s aerial photo."
          min={FIRST_YEAR} max={THIS_YEAR} value={s.year ?? THIS_YEAR} onChange={(y: number) => void setYear(y < THIS_YEAR ? y : null)}
          formatValue={(y) => (y < THIS_YEAR ? String(y) : "Today")} valueDisplay="text" isDisabled={!!why} disabledMessage={why} width="100%" />
      </StackItem>
      {s.year !== null && <StackItem className="ui-tap"><Button size={size} label="Back to today" onClick={today} width="100%" /></StackItem>}
    </VStack>
  );
}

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
          <StackItem className="ui-tap"><Button size={size} label="Back to today" onClick={today} /></StackItem>
        </HStack>
        <Text>{s.facts ? yearLine(year, s.facts, s.buildings) : "The completion dates did not load, so every building is shown."}</Text>
        <Cars s={s} year={year} />
        <YearFigures year={year} />
        <Text type="supporting" color="secondary">
          Only which buildings stand, the counted cars and any figures above are that year’s. Ground, trees, roads and the look of buildings are today’s. Demolished buildings, moving traffic and the satellite photo are left out.
          {s.facts && ` ${undatedCount(s.facts, s.buildings)} buildings and the residences have no known year and always show.`}
        </Text>
      </VStack>
    </Card>
  );
}
