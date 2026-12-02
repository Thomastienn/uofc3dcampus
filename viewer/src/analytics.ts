// Anonymous usage stats: small events posted to the Worker (worker.ts), which stores them in D1.
// No IP and no raw GPS; one random id per browser so visits can be counted. Off in dev, with ?dev, and from the Settings switch.
const OFF_KEY = "statsOff", ID_KEY = "statsId";
const skip = import.meta.env.DEV || new URLSearchParams(location.search).has("dev");

export const statsOn = () => localStorage.getItem(OFF_KEY) !== "1";
export const setStatsOn = (on: boolean) => (on ? localStorage.removeItem(OFF_KEY) : localStorage.setItem(OFF_KEY, "1"));

/** Event names the Worker accepts; keep in step with EVENTS in worker.ts. */
export type StatEvent = "open" | "search" | "pick" | "route" | "prefs" | "locate" | "fix";

export function stat(name: StatEvent, data: Record<string, string | number | boolean> = {}) {
  if (skip || !statsOn()) return;
  let id = localStorage.getItem(ID_KEY);
  if (!id) localStorage.setItem(ID_KEY, (id = crypto.randomUUID()));
  navigator.sendBeacon("/api/event", JSON.stringify({ name, device: id, mobile: matchMedia("(pointer: coarse)").matches, data }));
}
