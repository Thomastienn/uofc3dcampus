// The menu behind the three dots of a card's title (ui/Header.tsx): what is seldom needed, in words. The first tap on them draws it, so it opens by itself.
import type { DropdownMenuOption } from "@astryxdesign/core/DropdownMenu";
import { MoreMenu } from "@astryxdesign/core/MoreMenu";
import { useEffect, useState, type ReactNode } from "react";

export function CardMenu({ items, ...button }: { items: DropdownMenuOption[]; size: "md" | "lg"; label: string; icon: ReactNode }) {
  const [open, setOpen] = useState(false);
  // not open from the start: a menu drawn open does not take the focus, and the button that had it is gone
  useEffect(() => setOpen(true), []);
  return <MoreMenu {...button} alignment="end" items={items} isMenuOpen={open} onOpenChange={setOpen} />;
}
