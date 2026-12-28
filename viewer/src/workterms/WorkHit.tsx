// The search row that opens the co-op and internship programs (list.ts asksWork).
import { ListItem } from "@astryxdesign/core/List";
import { BriefcaseBusiness } from "lucide-react";
import { Disc } from "../ui/card/Disc";

export const WorkHit = ({ onWork }: { onWork: () => void }) => (
  <ListItem label="Co-op and internships" description="Each faculty's program, and when to apply" startContent={<Disc icon={BriefcaseBusiness} hue="teal" />} onClick={onWork} />
);
