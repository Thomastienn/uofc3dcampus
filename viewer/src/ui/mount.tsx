import "@astryxdesign/core/reset.css";
import "@astryxdesign/core/astryx.css";
import { Theme } from "@astryxdesign/core/theme";
import { useEffect, useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import { defaultThemeSlug, themes } from "../astryx-themes";
import { App } from "./App";
import { fetchAhead } from "./later/later";
import { subscribe } from "./paced";
import { ui } from "./store";

/** Draws the React overlay into a new element over the map. Resolves once it is drawn, which the loading screen waits for, or has failed to. */
export function mountUI(app: HTMLElement) {
  const root = document.createElement("div");
  root.className = "overlay";
  app.append(root);
  // its type too, if that takes no longer than this: without it the text is blank for a moment as the screen lifts
  const type = Promise.race([Promise.all([400, 500].map((w) => document.fonts.load(`${w} 1em Figtree`))), new Promise((late) => setTimeout(late, 300))]).catch(() => {});
  void fetchLater();
  return Promise.all([type, new Promise<void>((drawn) => createRoot(root, { onUncaughtError: (e) => (reportError(e), drawn()) }).render(<Themed drawn={drawn} />))]);
}

/** What the first view does without, in the background: the likeliest first taps as the loading screen (boot.ts) lifts, the rest once the campus is in, which needs the line more. */
async function fetchLater() {
  const page = document.documentElement, boot = document.getElementById("boot");
  if (boot) await once(boot, "leaving");
  await fetchAhead("lift");
  await once(page, "ready");
  await fetchAhead("ready");
}
/** Resolves when `el` has data-`name`. */
const once = (el: HTMLElement, name: string) => new Promise<void>((done) => {
  const look = () => { if (name in el.dataset) seen.disconnect(), done(); }, seen = new MutationObserver(look);
  seen.observe(el, { attributeFilter: [`data-${name}`] });
  look();
});

const app = <App />; // one element for good: a new mood draws what the theme changes, not the whole overlay

/** Light by day, dark at night, and the season's tint on the grays (style.css), as the scene on high shows them. */
function Themed({ drawn }: { drawn: () => void }) {
  const { night, season } = useSyncExternalStore(subscribe, () => ui.get().mood);
  useEffect(drawn, []);
  useEffect(() => {
    if (season) document.documentElement.dataset.season = season;
    else delete document.documentElement.dataset.season;
  }, [season]);
  return <Theme theme={themes[defaultThemeSlug]} mode={night ? "dark" : "light"}>{app}</Theme>;
}
