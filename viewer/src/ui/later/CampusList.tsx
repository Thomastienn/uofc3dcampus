import { List, ListItem } from "@astryxdesign/core/List";
import { Popover } from "@astryxdesign/core/Popover";
import { ChartNoAxesColumn, Check } from "lucide-react";
import { useState, type ReactNode } from "react";
import { CAMPUSES } from "../../campus/sites";
import { Disc } from "../card/Disc";
import { actions } from "../store";

/** The menu under `button` (ui/CampusMenu.tsx), whose first tap draws it: it starts open. */
export function CampusList({ current, onNumbers, button }: { current: string; onNumbers: () => void; button: ReactNode }) {
  const [open, setOpen] = useState(true);
  return <Popover label="Switch campus" isOpen={open} onOpenChange={setOpen} width={248} content={
    <List edge="flush">
      {CAMPUSES.map((c) => <ListItem key={c} label={c} isSelected={c === current}
        endContent={c === current && <Check size={16} />} onClick={() => { setOpen(false); actions.setCampus(c); }} />)}
      <ListItem label="Campus in numbers" startContent={<Disc icon={ChartNoAxesColumn} hue="cyan" />} onClick={() => { setOpen(false); onNumbers(); }} />
    </List>
  }>
    {button}
  </Popover>;
}
