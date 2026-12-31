// The faculties as every list here draws them, an icon and a colour each.
import { Atom, BicepsFlexed, Briefcase, Brush, ClipboardPlus, Cog, DraftingCompass, HandHeart, Landmark, PawPrint, Scale, School, Shapes, Stethoscope, type LucideIcon } from "lucide-react";
import type { Hue } from "../../ui/card/Disc";

/** code: the calendar's own, among a program's departments. label, hue: as on the map's Faculty mode (campus/modes/), the hue as near as an icon's colours come; the label short enough for a tile. */
export interface Faculty { code: string; label: string; icon: LucideIcon; hue: Hue }
export const FACULTIES: Faculty[] = [
  { code: "AR", label: "Arts", icon: Brush, hue: "orange" },
  { code: "SC", label: "Science", icon: Atom, hue: "blue" },
  { code: "EN", label: "Engineering", icon: Cog, hue: "red" },
  { code: "HA", label: "Business", icon: Briefcase, hue: "teal" },
  { code: "ED", label: "Education", icon: School, hue: "purple" },
  { code: "MD", label: "Medicine", icon: Stethoscope, hue: "cyan" },
  { code: "NU", label: "Nursing", icon: ClipboardPlus, hue: "blue" },
  { code: "KN", label: "Kinesiology", icon: BicepsFlexed, hue: "orange" },
  { code: "EV", label: "Architecture", icon: DraftingCompass, hue: "gray" },
  { code: "SW", label: "Social Work", icon: HandHeart, hue: "pink" },
  { code: "LA", label: "Law", icon: Scale, hue: "gray" },
  { code: "VM", label: "Vet Medicine", icon: PawPrint, hue: "green" },
  { code: "PPOL", label: "Public Policy", icon: Landmark, hue: "purple" },
];
/** What no faculty here gives: co-op, exchanges, graduate courses across faculties. */
export const OTHER: Faculty = { code: "other", label: "Other", icon: Shapes, hue: "gray" };
