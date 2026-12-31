// The first line of a place's or room's card: open, closing soon or closed, from the best hours there are. A tap unfolds the
// place's own week; a place with none of its own has its building's state and no week.
import { HStack } from "@astryxdesign/core/HStack";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Clock, DoorClosed, DoorOpen } from "lucide-react";
import type { ReactNode } from "react";
import { LibraryBody, saidOn, useLibraryHours } from "../../libraryhours/LibraryToday";
import { isLibrary } from "../../libraryhours/map";
import { Status } from "../../ui/card/Status";
import { buildingOf, ui, type Spot } from "../../ui/store";
import { OwnWords, WeekRows } from "./BuildingHours";
import { academicDay } from "./hours/academic";
import { newHours, scheduleWeek } from "./hours/changed";
import { dayOff } from "./hours/dated";
import { scheduleOn, ymd } from "./hours/dining";
import { campusClock } from "./hours/hours";
import { NewHours } from "./hours/NewHours";
import { hoursOf, mappedHours, openAt, outletOf, pageHours } from "./hours/spotHours";
import { openLook } from "./openNow";
import { day, factOf, osmWeek } from "./osmFacts";
import { isOld, LIMIT, pageRead, readOn } from "./sources";

/** Today's hours in one line under the state, and the week behind it. sub: hours as written, where they are not days and times. */
interface Own { today?: string; sub?: string; week: ReactNode }

export function PlaceHours({ place, at }: { place: Spot; at: Date }) {
  const { osm, academic, credits, dining } = ui.get(), wd = campusClock(at).day;
  const library = "kind" in place && place.placeId && isLibrary({ placeId: place.placeId }) ? { placeId: place.placeId } : undefined;
  const hours = useLibraryHours(!!library || isLibrary({ building: buildingOf(place) ?? undefined })); // the library's own hours come in while its card is up (openAt takes them)
  const closure = (d: string) => academicDay(academic, d).kind === "closure";
  const outlet = outletOf(place), now = outlet && scheduleOn(outlet.location.aemAttributes.hoursOfOperation.schedule, ymd(at)), served = now && scheduleWeek(now);
  const f = factOf(osm, place), page = pageHours(place), said = page ?? mappedHours(place), week = said ? osmWeek(said) : null;
  const from = page && "kind" in place ? credits.find((c) => c.what === place.service?.sources[0]) : undefined;
  const state = openAt(place, at), { unlisted, words } = dayOff(state.building && !state.live ? hoursOf(buildingOf(place)!) : undefined, at, academic, state);
  // not in a special period (Block Week): the state beside it is then not from the regular hours that changed
  const change = outlet?.changed && now?.type === "standard" && newHours(outlet.changed.date, served!, scheduleWeek(outlet.changed.was));
  const own: Own | null = library ? hours && { today: saidOn(hours, library, at), week: <LibraryBody to={library} at={at} /> }
    : served ? { today: served[wd], week: <>
      {now.type === "special" && <Text weight="semibold">{now.name}</Text>}
      <WeekRows week={served} today={wd} />
      {dining && isOld(dining.fetched, LIMIT.dining) && <Text type="supporting">{`Hours ${readOn(dining.fetched)}. They may have changed`}</Text>}
    </> }
    : said && (page || f) ? { today: closure(ymd(at)) ? week?.holidays : week?.week[wd], sub: week ? undefined : said, week: <>
      {week && <WeekRows week={week.week} today={wd} />}
      {week?.holidays && <HStack hAlign="between" gap={2}><Text color="secondary">Holidays</Text><Text hasTabularNumbers>{week.holidays}</Text></HStack>}
      <Text type="supporting">{page ? `From ${from?.source ?? "its own page"}${from?.read ? `, ${pageRead({ read: from.read, changed: from.changed })}` : ""}.` : `From OpenStreetMap, last edited ${day(f!.edited)}. May have changed.`}</Text>
    </> } : null;
  // its page gives its hours and none for today: that its building is open does not say it is
  const look = page && week && state.building && state.state === "open" ? { tone: "neutral" as const, say: "No hours listed today", when: "" } : openLook(state, at) ?? (own ? { tone: "neutral" as const, say: "Hours", when: "" } : unlisted && { tone: "neutral" as const, say: "Building hours not listed today", when: "" });
  if (!look) return null;
  // said only where the state above it does not: "Open until 19:00" has the half that matters
  const today = look.tone === "neutral" && own?.today && /^\d/.test(own.today) ? `Today ${own.today.replaceAll("-", "–")}` : own?.sub;
  return (
    <HStack gap={2} vAlign="center">
      <StackItem size="fill">
        <Status {...look} icon={look.tone === "neutral" ? Clock : look.tone === "error" ? DoorClosed : DoorOpen} sub={words.length ? <OwnWords words={words} /> : today && <Text type="supporting" weight="semibold" hasTabularNumbers>{today}</Text>}>
          {own && <VStack gap={1} paddingBlock={2}>{own.week}</VStack>}
        </Status>
      </StackItem>
      <NewHours changes={change ? [change] : []} />
    </HStack>
  );
}
