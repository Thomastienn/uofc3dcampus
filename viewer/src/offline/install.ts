// Putting the map on the home screen, where it opens like an app. Chrome and its kin hand the page their own prompt; an iPhone or iPad has
// none a page can open, so there we can only say the steps (InstallCard.tsx).

interface Prompt extends Event { prompt(): Promise<unknown> }
export type Way = "prompt" | "steps" | "other";

/** How this device adds the map; null: it runs from the home screen already. An iPad says it is a Mac, but one with a touch screen. */
export const wayOf = (agent: string, touches: number, installed: boolean, prompt: boolean): Way | null =>
  installed ? null : prompt ? "prompt" : /iPhone|iPad|iPod/.test(agent) || (/Macintosh/.test(agent) && touches > 1) ? "steps" : "other";

const KEY = "campusfinder.installAsked";
let held: Prompt | null = null, installed = matchMedia("(display-mode: standalone)").matches || !!(navigator as { standalone?: boolean }).standalone, asked = false;
try { asked = !!localStorage.getItem(KEY); } catch {} // storage blocked: asked again next time
const heard = new Set<() => void>(), tell = () => heard.forEach((f) => f());
// sent once, soon after the load: kept here, as what shows it comes later
addEventListener("beforeinstallprompt", (e) => (e.preventDefault(), (held = e as Prompt), tell()));
addEventListener("appinstalled", () => ((installed = true), tell()));

export const install = {
  subscribe: (f: () => void) => (heard.add(f), () => void heard.delete(f)),
  way: () => wayOf(navigator.userAgent, navigator.maxTouchPoints, installed, !!held),
  /** Whether the card on the map is still to be shown: until it is closed or used, and only where there is a way. */
  offered: () => !asked && ["prompt", "steps"].includes(install.way()!),
  /** Opens the browser's own prompt, which it allows once. */
  prompt() {
    void held?.prompt();
    held = null;
    install.close();
  },
  close() {
    asked = true;
    try { localStorage.setItem(KEY, "1"); } catch {} // storage blocked: closed for this visit
    tell();
  },
};
