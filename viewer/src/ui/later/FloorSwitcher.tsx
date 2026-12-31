import { Card } from "@astryxdesign/core/Card";
import { ToggleButton, ToggleButtonGroup } from "@astryxdesign/core/ToggleButton";
import { VStack } from "@astryxdesign/core/VStack";
import { useEffect, useRef } from "react";
import { size } from "../Header";
import { LOCATE_H } from "../LocateMe";
import { actions, type UIState } from "../store";

export function FloorSwitcher({ b, floor, insets }: { b: NonNullable<UIState["building"]>; floor: string | null; insets: UIState["insets"] | null }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.querySelector('[aria-pressed="true"], [aria-checked="true"]')?.scrollIntoView({ block: "nearest" });
  }, [floor, insets?.bottom]); // a raised sheet leaves the list less room
  // phones: between the search and locate me over the sheet
  const style = insets ? { top: insets.top + 8, maxHeight: Math.max(0, innerHeight - insets.top - insets.bottom - 16 - LOCATE_H) } : undefined;
  return (
    <Card elevation="med" padding={0.5} className="ui-floors" style={style}>
      <VStack isScrollable ref={ref}>
        <ToggleButtonGroup size={size} label={`${b.name} floors`} orientation="vertical" value={floor}
          onChange={(v) => actions.showFloor(typeof v === "string" ? v : null)}>
          {b.floors.map((f) => <ToggleButton key={f.id} value={f.id} label={`Floor ${f.level}`}>{f.level}</ToggleButton>)}
        </ToggleButtonGroup>
      </VStack>
    </Card>
  );
}
