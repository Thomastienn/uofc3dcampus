// While Meet is on under a route or another card: that the user still shares their location, or that the place is not the one they walk to any more.
import { Button } from "@astryxdesign/core/Button";
import { Radio, UsersRound } from "lucide-react";
import { size } from "../../ui/Header";
import { spotKey, spotName } from "../../ui/store";
import type { MeetState } from "./live";

export function MeetChip({ m, routed, onBack }: { m: MeetState; routed: boolean; onBack: () => void }) {
  const at = m.picked?.place, moved = routed && !!m.went && !!at && spotKey(at) !== m.went;
  return <Button size={size} className="ui-meet-chip" variant={moved ? "primary" : "secondary"} label={moved ? `Now meeting at ${spotName(at)}` : "Sharing your location"} icon={moved ? <UsersRound size={18} /> : <Radio size={18} color="var(--color-icon-orange)" />} onClick={onBack} />;
}
