// The Layers button beside Locate me (ui/LocateMe.tsx). Its panel (MapModes.tsx) is drawn from the first tap on.
import { IconButton } from "@astryxdesign/core/IconButton";
import { Layers } from "lucide-react";
import { useState } from "react";
import { size } from "../../ui/Header";
import { Apart } from "../../ui/later/Apart";
import { MapModes } from "../../ui/later/parts";
import type { UIState } from "../../ui/store";
import type { Item } from "../../warnings/list";
import { MAP_MODES } from "./mapModes";

export function MapModePicker({ s, ...rest }: { s: UIState; weather: boolean; warnings: Item[]; onHide?: () => void }) {
  const [asked, setAsked] = useState(false), mode = s.mapMode;
  const button = (ask?: () => void) => <IconButton size={size} variant={mode === "none" ? "ghost" : "secondary"} icon={<Layers size={18} />} tooltip="Layers"
    label={mode === "none" ? "Layers" : `Layers: ${MAP_MODES[mode][0]}`} {...(ask && { onClick: ask, "aria-haspopup": "dialog" as const, "aria-expanded": false })} />;
  return <Apart when={asked} fallback={button(() => setAsked(true))} onFail={() => setAsked(false)}><MapModes s={s} {...rest} button={button()} /></Apart>;
}
