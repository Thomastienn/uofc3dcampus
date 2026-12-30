import { Button } from "@astryxdesign/core/Button";
import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { size } from "./Header";
import { Apart } from "./later/Apart";
import { CampusList } from "./later/parts";

/** Which site the map is on and the way back, in a desktop's search card while that is not the main campus. Settings has the same choice at any time. */
export function CampusMenu({ current }: { current: string }) {
  const [asked, setAsked] = useState(false);
  const button = (ask?: () => void) => <Button size={size} variant="ghost" label={current} endContent={<ChevronDown size={14} />} {...(ask && { onClick: ask, "aria-haspopup": "dialog" as const, "aria-expanded": false })} />;
  return <Apart when={asked} fallback={button(() => setAsked(true))} onFail={() => setAsked(false)}><CampusList current={current} button={button()} /></Apart>;
}
