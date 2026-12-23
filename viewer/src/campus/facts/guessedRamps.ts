// Which floors have a ramp to the next building whose shape is a guess (explore/links/classify.ts), for the building's card.
import { useEffect, useState } from "react";
import type { Door } from "../../explore/doors";

let floors: Promise<Set<string>> | undefined;
/** Those of data/doors.json with a ramp on either side of the way. None without the file. */
const load = () => floors ??= fetch("/doors.json").then((r) => r.json())
  .then((doors: Door[]) => new Set(doors.filter((d) => d.way?.slope && !d.way.slope.steps).map((d) => d.floor)), () => (floors = undefined, new Set<string>()));

export function useGuessedRamps(ids: string[]) {
  const [ramped, set] = useState<Set<string>>();
  useEffect(() => { load().then(set); }, []);
  return ids.some((id) => ramped?.has(id));
}
