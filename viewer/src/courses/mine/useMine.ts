// The saved classes with today's schedule, for the card (ClassesPanel.tsx) and the row under the search field (NextClass.tsx).
import { useEffect, useState, useSyncExternalStore } from "react";
import { loadAcademic } from "../../campus/facts/facts";
import type { AcademicDates } from "../../campus/facts/hours/academic";
import { campusClock, campusIso } from "../../campus/facts/hours/hours";
import { sceneDate } from "../../life/clock";
import { loadCourses, loadSubject, type SubjectFile, type Term } from "../courses";
import { useMinute } from "../pulse/DayChart";
import { loadWhere, type Where } from "../where";
import { dayOf, mine, rowsOf } from "./mine";

interface Files { terms: Term[]; subjects: Record<string, SubjectFile>; dates: AcademicDates | null; where: Where | null }

/** file: undefined while it loads, null when it did not. rows, gone: mine.ts rowsOf. */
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
  const { rows, gone } = file ? rowsOf(list, file.terms, file.subjects, today) : { rows: [], gone: [] };
  return { list, file, rows, gone, today, min, day: dayOf(rows, file?.dates ?? null, today, min) };
}
