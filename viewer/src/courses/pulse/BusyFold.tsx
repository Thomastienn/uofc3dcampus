// On a building's card, one of its folded sections: how busy it probably is now, or at the time picked, and the day's bars, whose slider moves the How busy map with it.
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Gauge } from "lucide-react";
import { useEffect, useState, useSyncExternalStore, type CSSProperties } from "react";
import { loadAcademic } from "../../campus/facts/facts";
import type { AcademicDates } from "../../campus/facts/hours/academic";
import { campusIso } from "../../campus/facts/hours/hours";
import { sceneDate } from "../../life/clock";
import { Fold } from "../../ui/card/Fold";
import { Guess } from "../../ui/card/Guess";
import { occupancy } from "../../occupancy/live";
import { ui } from "../../ui/store";
import { day } from "../courses";
import { barsAt, barsOf, countedLevel, guessWhy, levelOf, loadBusy, nextClasses, whenAt, type Busy, type When } from "./busy";
import { COLORS, DayChart, OtherDay, useMinute } from "./DayChart";
import { busy, type Time } from "./live";
import { clock, LEVELS, OPENS, outlook } from "./pulse";

interface Here { id: string; file: Busy; dates: AcademicDates | null; when: When; next: Time | null; today: string; days: string[]; odds: string[] }
/** The guess for building `id`; null while it loads, where too few people come to make one, and on a day the timetable says nothing of with no class day to come. */
export function useBusy(id: string): Here | null {
  const [data, setData] = useState<{ file: Busy; dates: AcademicDates | null } | null>(null);
  const { picked } = useSyncExternalStore(busy.subscribe, busy.get);
  useMinute();
  useEffect(() => {
    let live = true;
    void Promise.all([loadBusy(), loadAcademic()]).then(([file, dates]) => live && file && setData({ file, dates }));
    return () => void (live = false);
  }, []);
  const here = data?.file.buildings[id];
  if (!here) return null;
  const { file, dates } = data, at = sceneDate(location.search), today = campusIso(at).slice(0, 10), when = whenAt(file, dates, at, picked), next = nextClasses(file, dates, today);
  return when.row === undefined && !next ? null : { id, file, dates, when, next, today, ...here };
}

const never = () => () => {};
/** The library's level now by its live count, as the map has it (busyLayer.ts); undefined for any other building and without a fresh count. */
const useCounted = (id: string) => countedLevel(useSyncExternalStore(id === "TFDL" ? occupancy.subscribe : never, occupancy.get).data);

/** The day so far and to come, as small as a word: a bar an hour, the one it is now in its level's colour. Too small to stripe, so the dashed word beside it says it is a guess. */
const MiniDay = ({ bars, now, is, label }: { bars: number[]; now: number; is: string; label: string }) => (
  <span className="pulse-mini" role="img" aria-label={label} style={COLORS}>
    {bars.flatMap((n, k) => (k % 2 ? [] : <i key={k} data-level={k / 2 === now >> 1 ? is : undefined} style={{ "--share": Math.max(n, bars[k + 1]) / 9 } as CSSProperties} />))}
  </span>
);

export function BusyFold({ here: { id, file, dates, when, next, today, days, odds } }: { here: Here }) {
  // a time picked here is for the map with this card open; the map mode keeps its own
  useEffect(() => () => { if (ui.get().mapMode !== "busy") busy.pick(null); }, []);
  const { date, row } = when, { bars, now, peak, i } = barsAt(days, when), counted = useCounted(id), words = bars.map((n, k) => LEVELS[(k === now ? counted : undefined) ?? levelOf(n)]);
  const nowSay = `${words[now] ?? LEVELS[counted ?? 0]} now`; // the night has no bar
  const at = clock(i + OPENS), sure = barsOf(odds, row)[i] * 10; // 0 with no classes, on a weekend and where few classes meet, none of which was tested
  if (row === undefined)
    return (
      <Fold value="busy" icon={Gauge} title="How busy" hint="No guess for this day">
        <HStack paddingBlock={2}><OtherDay file={file} dates={dates} next={next} today={today} /></HStack>
      </Fold>
    );
  return (
    <Fold value="busy" icon={Gauge} title={`How busy${when.now !== null ? "" : ` on ${day(date)}`}`} hint={
      when.now === null ? <Guess>{bars[peak] ? `Busiest at ${clock(peak + OPENS)}` : "Quiet all day"}</Guess>
        : <span className="ui-fold-hint"><MiniDay bars={bars} now={now} is={words[now]} label={outlook(words, when.now - OPENS)} />{counted === undefined ? <Guess>{nowSay}</Guess> : nowSay}</span>
    }>
      <VStack gap={3} paddingBlock={2}>
        <DayChart guess bars={bars.map((n, k) => ({ share: n / 9, level: words[k] }))} i={i} now={now} value={words[i]} text={words[i]} onPick={(slot) => busy.pick({ date, slot })} />
        <HStack gap={2} vAlign="center" wrap="wrap">{i === now && counted !== undefined ? <Text>{`${nowSay}, by the live count`}</Text>
          : <Guess icon={Gauge} what="How busy it is here is our guess" why={guessWhy(file, id)}>{`${words[i]} at ${at}${sure ? `, ${sure}% sure` : ""}`}</Guess>}<OtherDay file={file} dates={dates} next={next} today={today} /></HStack>
        <Text type="supporting">Each bar is against this building’s own busiest time.</Text>
      </VStack>
    </Fold>
  );
}
