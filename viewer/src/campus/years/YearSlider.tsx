// The time machine in the overlay: the year slider of Settings, and the card that says which year the map shows while it is a past one.
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { HStack } from "@astryxdesign/core/HStack";
import { Slider } from "@astryxdesign/core/Slider";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { useYearSeen } from "../../map/places/LotSeen";
import { size } from "../../ui/Header";
import type { UIState } from "../../ui/store";
import { setYear, THIS_YEAR } from "./past";
import { carCount, FIRST_YEAR, photoOf, undatedCount, yearLine } from "./years";

const today = () => void setYear(null);

export function YearSlider({ s }: { s: UIState }) {
  const why = s.route ? "Close the route to look at past years." : !s.canExplore ? "Loading 3D buildings…" : undefined;
  return (
    <VStack gap={2} hAlign="stretch">
      <Slider label="Year" description="Shows the buildings completed by then and the cars counted on that year’s aerial photo."
        min={FIRST_YEAR} max={THIS_YEAR} value={s.year ?? THIS_YEAR} onChange={(y: number) => void setYear(y < THIS_YEAR ? y : null)}
        formatValue={(y) => (y < THIS_YEAR ? String(y) : "Today")} valueDisplay="text" isDisabled={!!why} disabledMessage={why} width="100%" />
      {s.year !== null && <Button size={size} label="Back to today" onClick={today} />}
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
    </Text>
  );
}

export function YearNote({ s, year }: { s: UIState; year: number }) {
  return (
    <Card elevation="med" padding={3} className="ui-status">
      <VStack gap={2}>
        <HStack gap={2} vAlign="center">
          <StackItem size="fill"><Text weight="semibold" hasTabularNumbers>{`Campus in ${year}`}</Text></StackItem>
          <Button size={size} label="Back to today" onClick={today} />
        </HStack>
        <Text>{s.facts ? yearLine(year, s.facts, s.buildings) : "The completion dates did not load, so every building is shown."}</Text>
        <Cars s={s} year={year} />
        <Text type="supporting" color="secondary">
          Only buildings and counted cars change. Ground, trees and roads are today’s, and demolished buildings are missing.
          {s.facts && ` ${undatedCount(s.facts, s.buildings)} buildings and the residences have no known year and always show.`}
        </Text>
      </VStack>
    </Card>
  );
}
