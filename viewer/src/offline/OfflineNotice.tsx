import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { HStack } from "@astryxdesign/core/HStack";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import type { UIState } from "../ui/store";
import { update } from "./offline";

export const saved = (o: UIState["offline"]) => `${o.buildings} building${o.buildings === 1 ? "" : "s"} saved`;

/** Under search: no network, or a new build ready to load. */
export function OfflineNotice({ o }: { o: UIState["offline"] }) {
  if (o.update) return (
    <Card elevation="low" padding={2} className="ui-status">
      <HStack gap={2} vAlign="center">
        <StackItem size="fill"><Text>A new version is ready.</Text></StackItem>
        <Button size="sm" label="Reload" variant="primary" onClick={update} />
      </HStack>
    </Card>
  );
  if (o.online) return null;
  return (
    <Card elevation="low" padding={2} className="ui-status">
      <Text>{!o.version ? "Offline: only what this page already loaded works."
        : o.left > 0 ? `Offline: ${saved(o)}. Others open once you're back online.` : "Offline: the whole campus is saved."}</Text>
    </Card>
  );
}
