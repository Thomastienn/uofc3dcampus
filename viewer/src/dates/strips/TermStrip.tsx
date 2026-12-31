// The term as one bar: classes, breaks and exams at their length, each named under it with its days, and today marked over it.
import type { CSSProperties } from "react";
import type { AcademicDates } from "../../campus/facts/hours/academic";
import { dayText, leftText, termParts } from "../list";
import "./term.css";

const NAME = { classes: "Classes", break: "Break", exams: "Exams" };
/** "Jan 11": the weekday is in the list below. */
const day = (d: string) => dayText(d).replace(/^\w+\.?, /, "");
/** "Feb 14–20", "Apr 28–May 3" */
const days = (from: string, to: string) => `${day(from)}–${from.slice(0, 7) === to.slice(0, 7) ? Number(to.slice(8)) : day(to)}`;

export function TermStrip({ dates, today }: { dates: AcademicDates; today: string }) {
  const term = termParts(dates, today);
  if (!term) return null;
  const { name, parts, at } = term, along = (x: number) => `${x * 100}%`;
  const title = at === null ? `${name}, ${leftText({ from: parts[0].from }, today).toLowerCase()}` : name;
  return (
    <div className="term-strip" role="img" aria-label={`${title}${at === null ? "" : `, today ${day(today)}`}: ${parts.map((p) => `${NAME[p.kind].toLowerCase()} ${p.to ? `${day(p.from)} to ${day(p.to)}` : `from ${day(p.from)}`}`).join(", ")}`}>
      {/* the name goes to the side today is not on */}
      <div className="term-name" data-side={at !== null && at < 0.45 ? "end" : undefined}>{title}</div>
      <div className="term-bar">
        {parts.map((p) => <i key={p.from} data-part={p.kind} style={{ insetInlineStart: along(p.start), width: along(p.end - p.start) }} />)}
        {at !== null && <b data-side={at < 0.06 ? "start" : at > 0.94 ? "end" : undefined} style={{ insetInlineStart: along(at) }}><span>Today</span></b>}
      </div>
      <div className="term-parts">
        {parts.map((p) => <span key={p.from} data-part={p.kind} style={{ "--mid": along((p.start + p.end) / 2) } as CSSProperties}>{NAME[p.kind]}<br />{p.kind === "classes" || !p.to ? day(p.from) : days(p.from, p.to)}</span>)}
      </div>
    </div>
  );
}
