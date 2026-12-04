import "@astryxdesign/core/reset.css";
import "@astryxdesign/core/astryx.css";
import { Theme } from "@astryxdesign/core/theme";
import { useEffect, useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import { defaultThemeSlug, themes } from "../astryx-themes";
import { App } from "./App";
import { ui } from "./store";

/** Draws the React overlay into a new element over the map. */
export function mountUI(app: HTMLElement) {
  const root = document.createElement("div");
  root.className = "overlay";
  app.append(root);
  createRoot(root).render(<Themed />);
}

/** Light by day, dark at night, and the season's tint on the grays (style.css), as the scene on high shows them. */
function Themed() {
  const { night, season } = useSyncExternalStore(ui.subscribe, () => ui.get().mood);
  useEffect(() => {
    if (season) document.documentElement.dataset.season = season;
    else delete document.documentElement.dataset.season;
  }, [season]);
  return (
    <Theme theme={themes[defaultThemeSlug]} mode={night ? "dark" : "light"}>
      <App />
    </Theme>
  );
}
