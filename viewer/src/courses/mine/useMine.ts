// The saved classes with today's schedule, for the card (ClassesPanel.tsx) and the row under the search field (NextClass.tsx).
import { useEffect, useState, useSyncExternalStore } from "react";
import { loadAcademic } from "../../campus/facts/facts";
import type { AcademicDates } from "../../campus/facts/hours/academic";
import { campusClock, campusIso } from "../../campus/facts/hours/hours";
import { sceneDate } from "../../life/clock";
import { loadCourses, loadSubject, type SubjectFile, type Term } from "../courses";
import { useMinute } from "../pulse/DayChart";
import { dayName } from "../pulse/pulse";
import { loadWhere, type Where } from "../where";
import { dayOf, mine, type Row, type Slot } from "./mine";
import type { Mine } from "./paste";
import { mins } from "../courses";

interface Files { terms: Term[]; subjects: Record<string, SubjectFile>; dates: AcademicDates | null; where: Where | null }

/** file: undefined while it loads, null when it did not. rows: the classes found in the schedule; gone: those of a coming term it no longer has. A term that is over shows nothing. */
export function useMine() {
  const list = useSyncExternalStore(mine.subscribe, mine.get), [file, setFile] = useState<Files | null>();
  useMinute();
  const at = sceneDate(location.search), today = campusIso(at).slice(0, 10), { min } = campusClock(at);
  const codes = [...new Set(list.map((m) => m.subject))].sort().join();
  useEffect(() => {
    let live = true;
    void Promise.all([loadCourses(), loadAcademic(), loadWhere(), ...(codes ? codes.split(",") : []).map(async (c) => [c, await loadSubject(c)] as const)])
      .then(([ix, dates, where, ...files]) => live && setFile(ix && { terms: ix.terms, dates, where, subjects: Object.fromEntries(files) }), () => live && setFile(null));
    return () => void (live = false);
  }, [codes]);
  const rows: Row[] = [], gone: Mine[] = [];
  for (const m of file ? list : []) {
    // the files of a class just added are still coming
    if (!file!.subjects[m.subject] || !file!.terms.some((t) => t.id === m.term && t.to >= today)) continue;
    const s = file!.subjects[m.subject].sections[m.number]?.[m.term]?.find((x) => String(x.classNbr) === m.nbr);
    s ? rows.push({ m, s }) : gone.push(m);
  }
  return { list, file, rows, gone, today, min, day: dayOf(rows, file?.dates ?? null, today, min) };
}

/** When a class is, from now: "On now, until 13:45", "In 25 min", "Today at 14:00", "Mon, Jan 11 at 12:30". */
export function whenSay(x: Slot, date: string, today: string, min: number): string {
  const left = mins(x.start) - min;
  return date !== today ? `${dayName(date)} at ${x.start}` : left <= 0 ? `On now, until ${x.end}` : left < 60 ? `In ${left} min, at ${x.start}` : `Today at ${x.start}`;
}
