// The courses with a PASS study session today, as rows of the search list (CourseHits.tsx): offered above the subjects on
// days with some, and listed when a search asks for them. Its today is the app clock's (life/clock.ts).
import { Button } from "@astryxdesign/core/Button";
import { ListItem } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { BookOpen, Users } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { loadAcademic } from "../../campus/facts/facts";
import type { AcademicDates } from "../../campus/facts/hours/academic";
import { campusIso } from "../../campus/facts/hours/hours";
import { sceneDate } from "../../life/clock";
import { day, loadCourses, type CourseIndex, type CourseRef } from "../courses";
import { Disc } from "../../ui/card/Disc";
import { size } from "../../ui/Header";
import { asksPass, loadPass, passOn, passToday, type Pass } from "./pass";

export type PassToday = ReturnType<typeof passToday> & { fetched: string };
const today = () => campusIso(sceneDate(location.search)).slice(0, 10);
const load = (then: (d: [Pass | null, AcademicDates | null]) => void) => void Promise.all([loadPass(), loadAcademic()]).then(([all, a]) => then([all && passOn(all, a, today()), a]));
const count = (n: number) => `${n} ${n === 1 ? "course" : "courses"}`;

/** Today's courses when q asks for them; undefined when it does not, and until the files are in. */
export function usePassToday(ix: CourseIndex | null, q: string): PassToday | undefined {
  const asks = asksPass(q), [data, setData] = useState<[Pass | null, AcademicDates | null]>();
  useEffect(() => { if (asks) load(setData); }, [asks]);
  return useMemo(() => (asks && ix && data?.[0] ? { ...passToday(data[0], data[1], ix, today()), fetched: data[0].fetched } : undefined), [asks, ix, data]);
}

/** The way to the list with how many courses are on it, on a day it has some. */
export function PassOffer({ onOpen }: { onOpen: () => void }) {
  const [n, setN] = useState(0);
  useEffect(() => void loadCourses().then((ix) => ix && load(([p, a]) => p && setN(passToday(p, a, ix, today()).courses.length))), []);
  return n > 0 && <Button size={size} width="100%" style={{ gridColumn: "1 / -1", minHeight: size === "lg" ? "2.75rem" : undefined }} label={`Study sessions today, ${count(n)}`} icon={<Users size={18} />} onClick={onOpen}><>Study sessions today <Text hasTabularNumbers>{n}</Text></></Button>;
}

export function PassHits({ pass: { courses, say, fetched }, onCourse }: { pass: PassToday; onCourse: (c: CourseRef) => void }) {
  return (
    <>
      <ListItem align="first-line" startContent={<Disc icon={Users} hue="blue" />} label={courses.length ? `${count(courses.length)} with a study session today` : "No study sessions to list today"}
        description={<Text type="supporting" color="secondary" hasTabularNumbers>
          {`${say || "PASS sessions are group study, not classes. Open a course for the rooms."} Schedule read ${day(fetched)}.`}
        </Text>} />
      {courses.map(({ at, ...c }) => (
        <ListItem key={`${c.subject} ${c.number}`} label={`${c.subject} ${c.number}`} startContent={<Disc icon={BookOpen} hue="blue" />} onClick={() => onCourse(c)}
          description={<Text type="supporting" color="secondary" hasTabularNumbers>{`${at.map((s) => `${s.start}${s.only ? ` (${s.only})` : ""}`).join(", ")} · ${c.title}`}</Text>} />
      ))}
    </>
  );
}
