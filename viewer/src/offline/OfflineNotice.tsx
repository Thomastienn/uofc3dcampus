import { Card } from "@astryxdesign/core/Card";
import { Text } from "@astryxdesign/core/Text";
import type { UIState } from "../ui/store";

export const saved = (o: UIState["offline"]) => `${o.buildings} building${o.buildings === 1 ? "" : "s"} saved`;

/** Under search: no network. */
export function OfflineNotice({ o }: { o: UIState["offline"] }) {
  if (o.online) return null;
  return (
    <Card elevation="low" padding={2} className="ui-status">
      <Text>{!o.version ? "Offline: only what this page already loaded works."
        : o.left > 0 ? `Offline: ${saved(o)}. Others open once you're back online.` : "Offline: the whole campus is saved."}</Text>
    </Card>
  );
}
