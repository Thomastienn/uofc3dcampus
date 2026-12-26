// The week's events read for the Events button and its list: a chunk of its own, asked for once the map is up (main.ts).
import { sceneDate } from "../life/clock";
import { ui } from "../ui/store";
import { joinFeeds, loadEvents } from "./events";
import { soon } from "./soon";
import { buttonText, whatsOn, type Week } from "./week";

/** The clock the events are listed by: ?date= and ?time= move it. */
export const clock = () => sceneDate(location.search).getTime();
/** null: the calendars could not be read. */
export async function readWeek(): Promise<Week | null> {
  const store = await loadEvents();
  if (!Object.keys(store).length) return null;
  const week = whatsOn(joinFeeds(store, ui.get().buildings, clock()), clock());
  soon.set({ label: buttonText(week), today: week.today.length });
  return week;
}
