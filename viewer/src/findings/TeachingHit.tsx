// The search row that opens the teaching award winners (found.ts asksTeaching).
import { ListItem } from "@astryxdesign/core/List";
import { Trophy } from "lucide-react";
import { Disc } from "../ui/card/Disc";

export const TeachingHit = ({ onTeaching }: { onTeaching: () => void }) => (
  <ListItem label="Teaching award winners" description="The Students' Union's, chosen by students, by year" startContent={<Disc icon={Trophy} hue="orange" />} onClick={onTeaching} />
);
