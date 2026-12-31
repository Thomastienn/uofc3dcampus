// The twelve months from this one as a bar: today marked, and the days one can apply in, or the last of them, filled and named under it (year.ts).
import type { CSSProperties } from "react";
import type { Hue } from "../../ui/card/Disc";
import { isOn, spans, type Window } from "./year";
import "./year.css";

/** say: the window in a few words, under it. isFirst: the top one of a list, which names today for all where it has the room. */
export function YearStrip({ windows, today, hue, isFirst }: { windows: { window: Window; say: string }[]; today: string; hue: Hue; isFirst?: boolean }) {
  const names = windows.map(({ window, say }) => { const [s] = spans([window], today); return { say, on: isOn(window, today), mid: (s.start + s.end) / 2 }; });
  return (
    <span className="year-strip" style={{ "--year-fill": `var(--color-icon-${hue})` } as CSSProperties}>
      <span className="year-bar" aria-hidden>
        {windows.flatMap(({ window }, k) => spans([window], today).map((s) => <i key={`${k} ${s.start}`} data-point={s.point} style={{ insetInlineStart: `${s.start * 100}%`, width: `${(s.end - s.start) * 100}%` }} />))}
        <b style={{ insetInlineStart: `${((Number(today.slice(8)) - 0.5) / 31 / 12) * 100}%` }} />
      </span>
      <span className="year-names">
        {isFirst && names.every(({ on, mid }) => !on && mid > 0.35) && <span data-side="start">Today</span>}
        {names.map(({ say, on, mid }) => (
          <span key={say} data-on={on || undefined} data-side={on || mid < 0.12 ? "start" : mid > 0.85 ? "end" : undefined} style={{ "--mid": `${mid * 100}%` } as CSSProperties}>{on && !say.endsWith("all year") ? `Open now, ${say}` : say}</span>
        ))}
      </span>
    </span>
  );
}
