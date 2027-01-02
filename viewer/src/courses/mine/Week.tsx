// A week of classes as a timetable: a column a day, a block a class with its room, and a line at now. A tap picks a block, which the card shows whole over it.
import { Footprints } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { mins } from "../courses";
import { dayName } from "../pulse/pulse";
import { nameOf } from "./ics";
import type { Slot, weekWith } from "./mine";
import "./week.css";

/** Its term first: a class picked says which term is shown (mine.ts shownTerm). */
export const idOf = (date: string, x: Slot) => `${x.m.term} ${date} ${x.start} ${x.m.nbr}`;

/** place: a block's second line, and what a screen reader says of it. rushed: the blocks one cannot walk to in time, by idOf. */
export function Week({ days, today, min, picked, rushed, place, onPick }: {
  days: ReturnType<typeof weekWith>; today: string; min: number; picked?: string; rushed: Set<string>; place: (x: Slot) => { say: string; short: ReactNode }; onPick: (id: string) => void;
}) {
  const all = days.flatMap((d) => d.blocks.map((b) => b.x)), first = Math.floor(Math.min(...all.map((x) => mins(x.start))) / 60), last = Math.ceil(Math.max(...all.map((x) => mins(x.end))) / 60);
  const down = (at: number) => `calc(var(--hour) * ${at / 60 - first})`;
  return (
    <div className="week" style={{ "--days": days.length, "--hours": last - first } as CSSProperties}>
      <div className="week-hours" aria-hidden>{Array.from({ length: last - first }, (_, i) => <span key={i} style={{ top: down((first + i) * 60) }}>{first + i}:00</span>)}</div>
      {days.map(({ date, blocks, off }) => { const isNow = date === today && min >= first * 60 && min <= last * 60; return (
        <div key={date} className="week-day">
          <div className="week-head" data-today={date === today || undefined} aria-hidden>{dayName(date).slice(0, 3)}<b>{Number(date.slice(8))}</b></div>
          <div className="week-body" data-off={!!off || undefined}>
            {off && <span className="week-off">{off}</span>}
            {isNow && <i className="week-now" style={{ top: down(min) }} />}
            {blocks.map(({ x, lane, of }) => {
              const id = idOf(date, x), at = place(x), late = rushed.has(id);
              return (
                <button key={id} type="button" className="week-class" aria-pressed={id === picked} onClick={() => onPick(id)}
                  aria-label={[nameOf(x), `${dayName(date)}, ${x.start} to ${x.end}`, at.say, late && "tight walk to it"].filter(Boolean).join(", ")}
                  style={{ top: down(mins(x.start)), height: `calc(var(--hour) * ${(mins(x.end) - mins(x.start)) / 60})`, insetInlineStart: `${(lane / of) * 100}%`, width: `${100 / of}%` }}>
                  <b>{x.m.subject} {x.m.number}</b>
                  <span>{at.short}{late && <Footprints size={12} aria-hidden />}</span>
                </button>
              );
            })}
            {isNow && <i className="week-dot" style={{ top: down(min) }} />}
          </div>
        </div>
      ); })}
    </div>
  );
}
