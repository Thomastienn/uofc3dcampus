// On a building's card, one of its folded sections: how busy it probably is now, or at its busiest on the next class day, and the
// day's bars, whose slider moves the How busy map with it.
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Gauge } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { loadAcademic } from "../../campus/facts/facts";
import type { AcademicDates } from "../../campus/facts/hours/academic";
import { sceneDate } from "../../life/clock";
import { Fold } from "../../ui/card/Fold";
import { Guess } from "../../ui/card/Guess";
import { ui } from "../../ui/store";
import { day } from "../courses";
import { barsOf, guessWhy, levelOf, loadBusy, whenAt, type Busy, type When } from "./busy";
import { DayChart, useMinute } from "./DayChart";
import { busy } from "./live";
import { clock, LEVELS, OPENS, outlook } from "./pulse";

interface Here { file: Busy; when: When; days: string[]; odds: string[] }
/** The guess for building `id`; null while it loads, where too few classes meet to make one, and once the term has none left. */
export function useBusy(id: string): Here | null {
  const [data, setData] = useState<{ file: Busy; dates: AcademicDates | null } | null>(null);
  useMinute();
  useEffect(() => {
    let live = true;
    void Promise.all([loadBusy(), loadAcademic()]).then(([file, dates]) => live && file && setData({ file, dates }));
    return () => void (live = false);
  }, []);
  const here = data?.file.buildings[id], when = here && whenAt(data.file, data.dates, sceneDate(location.search));
  return here && when ? { file: data.file, when, ...here } : null;
}

export function BusyFold({ here: { file, when, days, odds } }: { here: Here }) {
  const { picked } = useSyncExternalStore(busy.subscribe, busy.get), date = picked?.date ?? when.date;
  // a time picked here is for the map with this card open; the map mode keeps its own
  useEffect(() => () => { if (ui.get().mapMode !== "busy") busy.pick(null); }, []);
  const bars = barsOf(days, when.date), words = bars.map((n) => LEVELS[levelOf(n)]), peak = bars.indexOf(Math.max(...bars));
  const now = when.live ? when.slot - OPENS : -1, i = picked && date === when.date ? picked.slot - OPENS : when.live ? now : peak;
  const at = clock(i + OPENS), sure = barsOf(odds, when.date)[i] * 10; // 0 on a weekend, which was not tested
  return (
    <Fold value="busy" icon={Gauge} hue="cyan" title={`How busy${when.live ? "" : ` on ${day(when.date)}`}`} hint={<Guess>{when.live ? outlook(words, now) : `Busiest at ${clock(peak + OPENS)}`}</Guess>}>
      <VStack gap={3} paddingBlock={2}>
        <DayChart guess bars={bars.map((n, k) => ({ share: n / 9, level: words[k] }))} i={i} now={now} value={words[i]} text={words[i]} onPick={(slot) => busy.pick({ date: when.date, slot })} />
        <HStack><Guess icon={Gauge} what="How busy it is here is our guess" why={guessWhy(file)}>{`${words[i]} at ${at}${sure ? `, ${sure}% sure` : ""}`}</Guess></HStack>
        <Text type="supporting">Each bar is against this building’s own busiest time.</Text>
      </VStack>
    </Fold>
  );
}
