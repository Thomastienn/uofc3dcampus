// A day in half hours, a bar each, with one slider over them: a tap, a drag and the arrow keys all pick a time.
import { Button } from "@astryxdesign/core/Button";
import type { ISODateString } from "@astryxdesign/core/Calendar";
import { DateInput } from "@astryxdesign/core/DateInput";
import { useSyncExternalStore, type CSSProperties } from "react";
import type { AcademicDates } from "../../campus/facts/hours/academic";
import { BUSY } from "../../campus/modes/mapModes";
import { onDay, type Busy } from "./busy";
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

/** Any day from today to the last the guess is for; no `file`, no guess. Beside it, back from a picked time to now, or, on a day with
 *  no classes, on to the `next` that has some. */
export function OtherDay({ file, dates, next, today }: { file: Busy | null; dates: AcademicDates | null; next: Time | null; today: string }) {
  const { picked } = useSyncExternalStore(busy.subscribe, busy.get);
  const pick = (date?: string) => busy.pick(file && date && date !== today ? onDay(file, dates, date, picked?.slot) : null);
  return <>
    {file && file.to > today && <DateInput label="Day" isLabelHidden size="sm" format="date_weekday" value={(picked?.date ?? today) as ISODateString} min={today as ISODateString} max={file.to as ISODateString} onChange={pick} />}
    <Shortcut next={next} today={today} picked={picked} />
  </>;
}
function Shortcut({ next, today, picked }: { next: Time | null; today: string; picked: Time | null }) {
  if (picked) return <Button size="sm" variant="secondary" label="Back to now" onClick={() => busy.pick(null)} />;
  return next && next.date !== today && <Button size="sm" variant="secondary" label={`See ${dayName(next.date)}`} tooltip="The next weekday with classes" onClick={() => busy.pick(next)} />;
}
