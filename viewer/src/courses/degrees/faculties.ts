// The faculties as every list here draws them, an icon and a colour each.
import { Atom, Briefcase, Brush, ClipboardPlus, Cog, DraftingCompass, Dumbbell, HandHeart, Landmark, PawPrint, Scale, School, Stethoscope, type LucideIcon } from "lucide-react";
import type { Hue } from "../../ui/card/Disc";

/** code: the calendar's own, among a program's departments. label: as on the map's Faculty mode (campus/modes/faculty.ts), short enough for a tile. */
export interface Faculty { code: string; label: string; icon: LucideIcon; hue: Hue }
export const FACULTIES: Faculty[] = [
  { code: "AR", label: "Arts", icon: Brush, hue: "pink" },
  { code: "SC", label: "Science", icon: Atom, hue: "green" },
  { code: "EN", label: "Engineering", icon: Cog, hue: "orange" },
  { code: "HA", label: "Business", icon: Briefcase, hue: "blue" },
  { code: "ED", label: "Education", icon: School, hue: "purple" },
  { code: "MD", label: "Medicine", icon: Stethoscope, hue: "red" },
  { code: "NU", label: "Nursing", icon: ClipboardPlus, hue: "cyan" },
  { code: "KN", label: "Kinesiology", icon: Dumbbell, hue: "teal" },
  { code: "EV", label: "Architecture", icon: DraftingCompass, hue: "gray" },
  { code: "SW", label: "Social Work", icon: HandHeart, hue: "pink" },
  { code: "LA", label: "Law", icon: Scale, hue: "blue" },
  { code: "VM", label: "Vet Medicine", icon: PawPrint, hue: "orange" },
  { code: "PPOL", label: "Public Policy", icon: Landmark, hue: "gray" },
];
