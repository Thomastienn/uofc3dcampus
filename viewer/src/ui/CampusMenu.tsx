import { Button } from "@astryxdesign/core/Button";
import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { MAIN } from "../campus/sites";
import { size } from "./Header";
import { Apart } from "./later/Apart";
import { CampusList } from "./later/parts";

/** Always show which site the map is on. Settings offers the same choice on phones. */
export function CampusMenu({ current, onNumbers }: { current: string; onNumbers: () => void }) {
  const [asked, setAsked] = useState(false);
  const button = (ask?: () => void) => <Button size={size} variant="ghost" label={current || MAIN} endContent={<ChevronDown size={14} />} {...(ask && { onClick: ask, "aria-haspopup": "dialog" as const, "aria-expanded": false })} />;
  return <Apart when={asked} fallback={button(() => setAsked(true))} onFail={() => setAsked(false)}><CampusList current={current} onNumbers={onNumbers} button={button()} /></Apart>;
}
