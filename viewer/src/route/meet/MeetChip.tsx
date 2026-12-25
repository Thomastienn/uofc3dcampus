// While Meet is on under a route, another card or Explore 3D: that the user still shares their location, or that the place is not the one they walk to any more.
import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { Radio, UsersRound } from "lucide-react";
import { size } from "../../ui/Header";
import { spotKey, spotName } from "../../ui/store";
import type { MeetState } from "./live";
import "./meet.css";

export function MeetChip({ m, routed, onBack, explore }: { m: MeetState; routed: boolean; onBack: () => void; explore?: boolean }) {
  const at = m.picked?.place, moved = routed && !!m.went && !!at && spotKey(at) !== m.went;
  return (
    <Card elevation="med" padding={0} className={explore ? "ui-meet-chip explore" : "ui-meet-chip"}>
      <Button size={size} width="100%" variant={moved ? "primary" : "ghost"} label={moved ? `Now meeting at ${spotName(at)}` : "Sharing your location"} icon={moved ? <UsersRound size={18} /> : <Radio size={18} color="var(--color-icon-orange)" />} onClick={onBack} />
    </Card>
  );
}
