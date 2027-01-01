import "@astryxdesign/core/reset.css";
import "@astryxdesign/core/astryx.css";
import { Theme } from "@astryxdesign/core/theme";
import { useEffect, useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import { defaultThemeSlug, themes } from "../astryx-themes";
import { App } from "./App";
import { fetchAhead } from "./later/later";
import { subscribe } from "./paced";
import { isDark, ui } from "./store";
import { keepUnscrolled } from "./unscrolled";

/** Draws the React overlay into a new element over the map. */
export async function mountUI(app: HTMLElement) {
  const root = document.createElement("div");
  root.className = "overlay";
  app.append(root);
  keepUnscrolled(window);
  // the page's own search bar has read these files (index.html), so this takes no time: without it the text it hands over goes blank for a moment
  await Promise.race([Promise.all([400, 500].map((w) => document.fonts.load(`${w} 1em Figtree`))), new Promise((late) => setTimeout(late, 300))]).catch(() => {});
  createRoot(root).render(<Themed />);
  void fetchLater();
}

/** What the first screen does without, in the background: the likeliest first taps as the loading screen (boot.ts) lifts, the rest once the campus is in, which needs the line more. */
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

/** Light or dark by the Theme pick, on Auto as the scene's day and night, and its season's tint on the grays (style.css). */
function Themed() {
  const dark = useSyncExternalStore(subscribe, () => isDark(ui.get())), { season } = useSyncExternalStore(subscribe, () => ui.get().mood);
  useEffect(() => {
    if (season) document.documentElement.dataset.season = season;
    else delete document.documentElement.dataset.season;
  }, [season]);
  return <Theme theme={themes[defaultThemeSlug]} mode={dark ? "dark" : "light"}>{app}</Theme>;
}
