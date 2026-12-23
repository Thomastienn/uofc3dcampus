// A round tinted icon: what kind of thing a row, a shortcut or a card section is about, told by colour before it is read.
import type { LucideIcon } from "lucide-react";
import "./card.css";

/** The theme's paired hues (--color-background-*, --color-icon-*). A map place takes its pin's (map/places/cards/SpotItem.tsx HUES). */
export type Hue = "red" | "orange" | "green" | "teal" | "cyan" | "blue" | "purple" | "pink" | "gray";

/** size: "sm" in rows and headings, "lg" over a label (shortcuts). */
export const Disc = ({ icon: Icon, hue = "gray", size = "sm" }: { icon: LucideIcon; hue?: Hue; size?: "sm" | "lg" }) => (
  <span className="ui-disc" data-size={size} aria-hidden style={{ background: `var(--color-background-${hue})`, color: `var(--color-icon-${hue})` }}>
    <Icon size={size === "lg" ? 22 : 16} />
  </span>
);
