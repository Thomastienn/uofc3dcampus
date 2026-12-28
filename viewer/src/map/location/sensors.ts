// The one life of GPS, compass and motion (gps.ts, heading.ts, motion.ts): each is off until a tap starts it, on while it is read, and
// paused while the page is hidden, unless something hidden still needs to know where the user is. Paused, nothing is asked of the phone.

type Life = "off" | "on" | "paused";
interface Sensor { life: Life; listen: () => () => void; stop: () => void }

const all: Sensor[] = [];
let needed = () => false;

function become(s: Sensor, life: Life) {
  if (s.life === life) return;
  if (s.life === "on") s.stop();
  s.life = life;
  if (life === "on") s.stop = s.listen();
}
const awake = () => !globalThis.document?.hidden || needed();
/** Pauses or resumes what is on: the page was hidden or shown, or what needs the sensors has changed. */
export function checkSensors() {
  for (const s of all) if (s.life !== "off") become(s, awake() ? "on" : "paused");
}

/** Location is turned off: only a new tap starts any of them again. */
export const stopSensors = () => all.forEach((s) => become(s, "off"));

/** From now on a hidden page pauses them, unless it `need`s them. */
export function pauseHidden(need: () => boolean) {
  needed = need;
  document.addEventListener("visibilitychange", checkSensors);
}

/** `listen` starts reading it and returns the stop. Permission is asked for before start(), once: a resume only listens again. */
export function sensor(listen: () => () => void) {
  const s: Sensor = { life: "off", listen, stop: () => {} };
  all.push(s);
  return {
    /** Started and not stopped since: on, or paused for now. */
    started: () => s.life !== "off",
    start: () => become(s, awake() ? "on" : "paused"),
    stop: () => become(s, "off"),
  };
}
