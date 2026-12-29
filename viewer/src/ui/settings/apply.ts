// The Labels, Models, Traffic, Theme and comfort settings put on the map: the saved ones at startup, then each change, which is remembered.
import { BARE } from "../../quality";
import { readTraffic, TRAFFIC_KEY, type Traffic } from "../../life/movers/cars/rush";
import { DARK_DEVICE, THEME_KEY, type Theme } from "../../life/clock";
import { clockChanged } from "../../life/hooks";
import type { Stage } from "../../stage";
import { ui } from "../store";
import { COMFORT_KEY, type Comfort } from "./comfort";
import { LABEL_KINDS, LABELS_KEY, readLabels, recall, remember, type LabelKind, type Labels } from "./labels";
import { MODEL_KINDS, MODELS_KEY, readModels, type ModelKind, type Models } from "./models";

const RAIL_OPENED = 1987; // the C-Train reached University in September 1987 (models/STN_UNIVERSITY/refpack/REFS.md)

interface Deps {
  exteriors: { textures(on: boolean): void };
  surr: { setEnabled(on: boolean): void };
  showExteriors(): void;
  /** Save the labels and models switches (camera/link.ts keep). */
  keep: boolean;
}

export function applySettings(st: Stage, { exteriors, surr, showExteriors, keep }: Deps) {
  /** Show the tag categories that are on (campus/tags.css hides each `no-<kind>`) and remember them. */
  function setLabels(l: Labels) {
    ui.set({ labels: l });
    for (const k of Object.keys(LABEL_KINDS) as LabelKind[]) st.labels.domElement.classList.toggle(`no-${k}`, !l[k]);
    if (keep) remember(LABELS_KEY, JSON.stringify(l));
  }
  setLabels(readLabels(() => localStorage.getItem(LABELS_KEY)));

  /** Show the model kinds that are on (stage.ts parts; exteriors by code in campus/selection/shown.ts) and remember them. Scenery off hides
   *  the BARE kinds whatever the switches say; they come back as set on leaving it. */
  function setModels(m: Models) {
    ui.set({ models: m });
    const bare = !st.graphics().scenery;
    const still = ui.get().traffic === "off" || ui.get().year !== null; // hides the moving cars, buses and plow (traffic.ts parks none either): a past year shows counted cars only
    const noRail = (ui.get().year ?? RAIL_OPENED) < RAIL_OPENED; // the track and its trains
    for (const k of Object.keys(MODEL_KINDS) as ModelKind[])
      st.part(k).visible = m[k] && !(bare && BARE.includes(k)) && !(still && k === "traffic") && !(noRail && k === "trains");
    surr.setEnabled(m.surroundings);
    if (keep) remember(MODELS_KEY, JSON.stringify(m));
    showExteriors(); // redraws and renews the shadow map
  }
  setModels(readModels(() => localStorage.getItem(MODELS_KEY)));
  let sky = st.graphics().sky;
  st.onLevel(() => {
    setModels(ui.get().models);
    exteriors.textures(ui.get().layers.textures && st.graphics().textures);
    if (sky !== st.graphics().sky) (sky = !sky), clockChanged(); // lookDate reads it
  });

  /** The Theme pick: the overlay follows the store, the map its light or its hour (life/hooks.ts lookDate). */
  function setTheme(theme: Theme) {
    ui.set({ theme });
    remember(THEME_KEY, theme);
    themed();
  }
  const themed = () => (sky || st.plainLight(), clockChanged());
  globalThis.matchMedia?.(DARK_DEVICE).addEventListener("change", () => ui.get().theme === "device" && (ui.set({ theme: "device" }), themed()));

  /** Label size and the feel of Explore 3D: the stage and Explore read them as they draw. */
  function setComfort(comfort: Comfort) {
    ui.set({ comfort });
    remember(COMFORT_KEY, JSON.stringify(comfort));
    st.redraw();
  }

  /** The Traffic setting (life/movers/cars/traffic.ts reads it): remembered. */
  function setTraffic(t: Traffic) {
    ui.set({ traffic: t });
    setModels(ui.get().models);
    remember(TRAFFIC_KEY, t);
  }
  setTraffic(readTraffic(recall(TRAFFIC_KEY)));

  return { setLabels, setModels, setTraffic, setTheme, setComfort };
}
