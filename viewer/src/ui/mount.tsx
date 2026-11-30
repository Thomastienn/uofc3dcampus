import "@astryxdesign/core/reset.css";
import "@astryxdesign/core/astryx.css";
import { Theme } from "@astryxdesign/core/theme";
import { createRoot } from "react-dom/client";
import { defaultThemeSlug, themes } from "../astryx-themes";
import { App } from "./App";

/** Draws the React overlay into a new element over the map. */
export function mountUI(app: HTMLElement) {
  const root = document.createElement("div");
  root.className = "overlay";
  app.append(root);
  createRoot(root).render(
    <Theme theme={themes[defaultThemeSlug]} mode="light">
      <App />
    </Theme>,
  );
}
