import "@astryxdesign/core/reset.css";
import "@astryxdesign/core/astryx.css";
import { Theme } from "@astryxdesign/core/theme";
import { useEffect, useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import { defaultThemeSlug, themes } from "../astryx-themes";
import { App } from "./App";
import { fetchRest } from "./later/later";
import { subscribe } from "./paced";
import { ui } from "./store";

/** Draws the React overlay into a new element over the map. */
export function mountUI(app: HTMLElement) {
  const root = document.createElement("div");
  root.className = "overlay";
  app.append(root);
  createRoot(root).render(<Themed />);
  // what the first screen does without comes in behind the campus, which needs the line more
  const seen = new MutationObserver(start);
  function start() {
    if (!document.documentElement.dataset.ready) return;
    seen.disconnect();
    void fetchRest();
  }
  seen.observe(document.documentElement, { attributeFilter: ["data-ready"] });
  start();
}

const app = <App />; // one element for good: a new mood draws what the theme changes, not the whole overlay

/** Light by day, dark at night, and the season's tint on the grays (style.css), as the scene on high shows them. */
function Themed() {
  const { night, season } = useSyncExternalStore(subscribe, () => ui.get().mood);
  useEffect(() => {
    if (season) document.documentElement.dataset.season = season;
    else delete document.documentElement.dataset.season;
  }, [season]);
  return <Theme theme={themes[defaultThemeSlug]} mode={night ? "dark" : "light"}>{app}</Theme>;
}
