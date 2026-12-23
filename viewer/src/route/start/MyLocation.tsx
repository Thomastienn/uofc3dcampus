// "Use my location": asks the phone where it is and hands over the fix once it comes. For a route's start (DirectionsPanel.tsx)
// and for Nearest (map/places/cards/NearestPanel.tsx).
import { Button } from "@astryxdesign/core/Button";
import { Text } from "@astryxdesign/core/Text";
import { LocateFixed } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { size } from "../../ui/Header";
import { actions, ui, type Spot } from "../../ui/store";

/** here: where the user is now, null while unknown, blocked or off campus. onFix: told once, on the fix that comes after ask(). */
export function useMyLocation(onFix: (here: Spot) => void) {
  const { gps } = useSyncExternalStore(ui.subscribe, ui.get), here = actions.here(), fixed = !!here;
  /** "Use my location" was tapped here: the next fix is taken, with no list to pick from. callOff() ends it, and so does a block or a fix off campus; "not available" does not: phones report it between fixes while the watch goes on. Never set after an earlier fix: locate() shows that old spot first, even when blocked since. */
  const [asked, setAsked] = useState(false);
  useEffect(() => {
    if (!asked) return;
    if (here) onFix(here);
    else if (gps.msg && (gps.fixed || !gps.on)) setAsked(false);
  }, [asked, fixed, gps.on, gps.fixed, gps.msg]); // not gps: it is new on every fix, and the fix is told once
  return {
    here, asked,
    finding: !gps.msg && (asked || (gps.on && !gps.fixed)),
    ask: () => (setAsked(!gps.fixed), actions.locate()),
    callOff: () => setAsked(false),
  };
}

/** The panel's main button while the user's position is unknown, and what to do when it stays so. */
export function LocateButton({ finding, ask }: Pick<ReturnType<typeof useMyLocation>, "finding" | "ask">) {
  const { gps } = useSyncExternalStore(ui.subscribe, ui.get);
  return (
    <>
      <Button size={size} label={finding ? "Finding location…" : "Use my location"} width="100%" variant="primary" icon={<LocateFixed size={18} />} isDisabled={finding} onClick={ask} />
      {gps.msg && <Text type="supporting" color="secondary" role="status">Location unavailable. Search for a room near you instead.</Text>}
    </>
  );
}
