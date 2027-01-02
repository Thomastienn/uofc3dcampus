// A day in half hours, a bar each, with one slider over them: a tap, a drag and the arrow keys all pick a time.
import { Button } from "@astryxdesign/core/Button";
import type { ISODateString } from "@astryxdesign/core/Calendar";
import { DateInput } from "@astryxdesign/core/DateInput";
import { useEffect, useRef, useSyncExternalStore, type CSSProperties } from "react";
import type { AcademicDates } from "../../campus/facts/hours/academic";
import { BUSY } from "../../campus/modes/mapModes";
import { loadBusy, onDay } from "./busy";
import { busy, type Time } from "./live";
import { clock, dayName, OPENS } from "./pulse";
import "./pulse.css";

/** The levels in the colours the How busy map mode has them in, so the chart's key is the map's too. */
export const COLORS = { "--quiet": BUSY[0], "--steady": BUSY[1], "--busy": BUSY[2] } as CSSProperties;
/** Draws the page again each minute, so "now" stays so. */
const minutes = (tell: () => void) => { const t = setInterval(tell, 60_000); return () => clearInterval(t); };
export const useMinute = () => useSyncExternalStore(minutes, () => Math.floor(Date.now() / 60_000));

/** bars: from OPENS on; share: of the chart's height. i: the picked bar; now: the one of this half hour, -1 for none. value: what rides over
 *  the picked bar; text: the same for a screen reader. guess: the amounts are guessed, so the bars are striped. */
export function DayChart({ bars, i, now, value, text, guess, onPick }: { bars: { share: number; level: string }[]; i: number; now: number; value: string; text: string; guess?: boolean; onPick: (slot: number) => void }) {
  return (
    <div className="pulse-chart" data-guess={guess || undefined} style={{ ...COLORS, "--slots": bars.length, "--at": i } as CSSProperties}>
      <output className="pulse-value" data-side={i < 5 ? "start" : i > bars.length - 6 ? "end" : undefined}>{value}</output>
      <div className="pulse-bars" aria-hidden>
        {bars.map((x, k) => <i key={k} data-level={x.level} data-picked={k === i || undefined} data-now={k === now || undefined} style={{ "--share": x.share } as CSSProperties} />)}
      </div>
      <input type="range" min={0} max={bars.length - 1} value={i} aria-label="Time of day" aria-valuetext={`${clock(i + OPENS)}, ${text}`} onChange={(e) => onPick(+e.target.value + OPENS)} />
      <div className="pulse-hours" aria-hidden>{bars.map((_, k) => <span key={k} data-now={k === now || undefined}>{k === now ? "Now" : (k + OPENS) % 8 || (now >= 0 && Math.abs(k - now) < 4) ? "" : clock(k + OPENS)}</span>)}</div>
    </div>
  );
}

/** Any day from today to `last`, the last one a guess is for; no `last`, no guess. Beside it, back from a picked time to now, or, on a day with
 *  no classes, on to the `next` that has some. */
export function OtherDay({ last, dates, next, today }: { last?: string; dates: AcademicDates | null; next: Time | null; today: string }) {
  const { picked } = useSyncExternalStore(busy.subscribe, busy.get), asked = useRef<string>(null);
  useEffect(() => () => void (asked.current = null), []);
  async function pick(date = today) {
    asked.current = date;
    const guess = date === today ? null : await loadBusy(date); // another term's has other busiest times, and may still be on its way
    if (asked.current === date && (guess || date === today)) busy.pick(guess && onDay(guess, dates, date, picked?.slot));
  }
  return <>
    {last && last > today && <DateInput label="Day" isLabelHidden size="sm" format="date_weekday" value={(picked?.date ?? today) as ISODateString} min={today as ISODateString} max={last as ISODateString} onChange={(date) => void pick(date)} />}
    <Shortcut next={next} today={today} picked={picked} />
  </>;
}
function Shortcut({ next, today, picked }: { next: Time | null; today: string; picked: Time | null }) {
  if (picked) return <Button size="sm" variant="secondary" label="Back to now" onClick={() => busy.pick(null)} />;
  return next && next.date !== today && <Button size="sm" variant="secondary" label={`See ${dayName(next.date)}`} tooltip="The next weekday with classes" onClick={() => busy.pick(next)} />;
}
