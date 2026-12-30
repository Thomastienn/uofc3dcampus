// The menu behind the three dots of a card's title (ui/Header.tsx): what is seldom needed, in words. The first tap on them draws it, so it starts open.
import type { DropdownMenuOption } from "@astryxdesign/core/DropdownMenu";
import { MoreMenu } from "@astryxdesign/core/MoreMenu";
import { useState, type ReactNode } from "react";

export function CardMenu({ items, ...button }: { items: DropdownMenuOption[]; size: "md" | "lg"; label: string; icon: ReactNode }) {
  const [open, setOpen] = useState(true);
  return <MoreMenu {...button} alignment="end" items={items} isMenuOpen={open} onOpenChange={setOpen} />;
}
