// The days ahead as bars, each as high as its count, and a last cell for what comes after them. A tap picks one, for a list under it to follow.
import { ArrowRight } from "lucide-react";
import type { CSSProperties } from "react";
import type { Hue } from "../../ui/card/Disc";
import "./days.css";

const named = (day: string, how: Intl.DateTimeFormatOptions) => new Date(`${day}T12:00:00Z`).toLocaleDateString("en-US", { ...how, timeZone: "UTC" });

/** days: from today on, each with its count; say: the count in words, for who cannot see its bar; full: the count that fills a bar, or the highest where that is more; later: the last cell, its name and count. */
export function DayStrip({ days, say, full = 1, hue, later, picked, onPick }: {
  days: { day: string; n: number }[]; say: (n: number) => string; full?: number; hue: Hue; later?: { name: string; n: number }; picked: string | null; onPick: (name: string) => void;
}) {
  const most = Math.max(full, ...days.map((d) => d.n));
  const cell = (name: string, long: string, n: number) => ({ type: "button", className: "day-cell", disabled: !n, "aria-label": `${long}, ${say(n)}`, "aria-pressed": name === picked, onClick: () => onPick(name) }) as const;
  return (
    <div className="day-strip" role="group" aria-label="Day" style={{ "--day-hue": `var(--color-icon-${hue})`, "--day-rest": `var(--color-background-${hue})` } as CSSProperties}>
      {days.map(({ day, n }, i) => (
        <button key={day} {...cell(day, `${i ? "" : "Today, "}${named(day, { weekday: "long", month: "long", day: "numeric" })}`, n)}>
          <i style={{ "--share": n / most } as CSSProperties} />
          {i ? named(day, { weekday: "short" }) : "Today"}
          <b>{Number(day.slice(8))}</b>
        </button>
      ))}
      {!!later?.n && <button {...cell(later.name, later.name, later.n)}><i><ArrowRight size={18} aria-hidden /></i>{later.name}</button>}
    </div>
  );
}
