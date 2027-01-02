// What the offline cache holds and how one build's cache carries into the next. Shared by the service worker (sw.ts),
// the page (offline.ts) and the build (bake/offline.ts), so no DOM, worker or node APIs here.

/** One build's files: path -> [content hash, bytes on disk, bytes over the wire]. bake/offline.ts writes it as /offline.json. */
export interface Manifest {
  version: string;
  files: Record<string, [hash: string, size: number, wire: number]>;
}

export const MANIFEST = "/offline.json";
export const PREFIX = "campus-";
export const cacheName = (version: string) => PREFIX + version;

/** Root files the app fetches (files.test.ts checks src for others). Every other root file is bake input left in data/. */
export const ROOT = ["/index.html", "/campus.json", "/clubs.json", "/layout.json","/amenities.json", "/places.json", "/lockers.json", "/printers.json", "/osm_facts.json", "/building_info.json", "/dining.json", "/academic_dates.json", "/parking.json", "/parking_seen.json", "/loops.json", "/stars.json", "/transit_timetable.json", "/models.json", "/marks.json","/osm.json", "/props.json", "/doors.json", "/party_walls.json", "/looks.json", "/room_facts.json", "/course_index.json", "/course_topics.json", "/course_ids.json", "/needs_manual.json", "/word_vectors.bin", "/programs.json", "/student_awards.json", "/work_terms_manual.json", "/page_facts.json","/class_buildings.json", "/pass.json", "/bookable_rooms.json"];
/** Folders the app fetches from; raster_fit_check/ is a bake debug picture. */
const DIRS = /^\/(assets|bin|busy|clouds|enrolment|floors|found|graph|grading|floor_png|images|interiors|models|osm|parking_seen_years|subjects)\//;

/** A built file the offline cache manages: anything else goes to the network as before. */
export const kept = (path: string) => ROOT.includes(path) || DIRS.test(path);

/** The file a page load of `path` gets: only "/" is the app, the plain pages (src/pages/) come from the network. */
export const pageFile = (path: string) => (path === "/" ? "/index.html" : path);

/** What only an opened building, a Graphics level above Very low, Explore or a search asks for. */
const ASKED = /^\/((props|course_topics|course_ids|needs_manual|student_awards|page_facts)\.json|word_vectors\.bin|bin\/(.+\.floors|feet|footing|low|scenery|under)\.bin|assets\/draco_.+)$/;
/** High's own (map/ground/kerb/ and grown/), megabytes: like the models, saved only once it is fetched. */
const HIGH = /^\/(bin\/(kerbs|stands)\.bin|assets\/bark-.+)$/;
const campus = (m: Manifest) => Object.keys(m.files).filter((p) => (ROOT.includes(p) || /^\/(assets|bin|busy)\//.test(p)) && !HIGH.test(p));

/** Saved at install, so any build opens offline: the page, its code, and the map and campus every visit loads. */
export const shell = (m: Manifest) => campus(m).filter((p) => !ASKED.test(p));
/** Saved when it is first fetched, or in the background (offline.ts), so any building opens offline. */
export const rest = (m: Manifest) => campus(m).filter((p) => ASKED.test(p));

/** A new build's cache from the last one's: unchanged files are copied, changed ones fetched again, gone ones dropped. */
export function carryOver(old: Manifest, now: Manifest, saved: string[]) {
  const copy: string[] = [], refetch: string[] = [];
  for (const p of saved) {
    const n = now.files[p];
    if (!n) continue;
    (old.files[p]?.[0] === n[0] ? copy : refetch).push(p);
  }
  return { copy, refetch };
}

/** What is saved: buildings with a floor plan, bytes on disk, those of the whole campus (all), and the files and wire bytes left for it. */
export function stats(m: Manifest, saved: string[]) {
  const have = new Set(saved);
  const buildings = new Set(saved.filter((p) => /^\/bin\/.+\.floors\.bin$/.test(p))).size;
  let bytes = 0, all = 0, left = 0;
  const todo: string[] = [];
  for (const [p, [, size, wire]] of Object.entries(m.files)) {
    all += size;
    if (have.has(p)) bytes += size;
    else (todo.push(p), (left += wire));
  }
  return { buildings, bytes, all, left, todo };
}
