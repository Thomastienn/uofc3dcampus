import { Button } from "@astryxdesign/core/Button";
import { List, ListItem } from "@astryxdesign/core/List";
import { Popover } from "@astryxdesign/core/Popover";
import { Check, ChevronDown } from "lucide-react";
import { useState } from "react";
import { CAMPUSES, MAIN } from "../campus/sites";
import { actions } from "./store";
import { size } from "./Header";

/** Always show which site the map is on. Settings offers the same choice on phones. */
export function CampusMenu({ current }: { current: string }) {
  const [open, setOpen] = useState(false);
  return <Popover label="Switch campus" isOpen={open} onOpenChange={setOpen} width={248} content={
    <List edge="flush">
      {CAMPUSES.map((c) => <ListItem key={c} label={c} isSelected={c === current}
        endContent={c === current && <Check size={16} />} onClick={() => { setOpen(false); actions.setCampus(c); }} />)}
    </List>
  }>
    <Button size={size} variant="ghost" label={current || MAIN} endContent={<ChevronDown size={14} />} />
  </Popover>;
}
