// The overlay's offline parts in Settings, and the ?dev readout. The notices under search are in OfflineNotice.tsx.

import { Button } from "@astryxdesign/core/Button";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";
import { Text } from "@astryxdesign/core/Text";
import { Download } from "lucide-react";
import { useEffect } from "react";
import { size } from "../ui/Header";
import type { UIState } from "../ui/store";
import { refresh, saveAll } from "./offline";
import { saved } from "./OfflineNotice";

const mb = (b: number) => `${b < 10e6 ? (b / 1e6).toFixed(1) : Math.round(b / 1e6)} MB`;

/** Settings: what is saved, and the whole-campus download. */
export function OfflineSettings({ o }: { o: UIState["offline"] }) {
  useEffect(() => void refresh(), []);
  if (!o.version) return <Text type="supporting" color="secondary">Works offline from your next visit, where the browser can.</Text>;
  return (
    <>
      {o.progress !== null ? <ProgressBar label="Downloading campus…" value={o.progress * 100} hasValueLabel />
        : <ProgressBar label={`${o.left > 0 ? saved(o) : "Whole campus saved"}, ${mb(o.bytes)}`} value={o.bytes} max={o.all} hasValueLabel />}
      {o.progress === null && o.left > 0 && <Text type="supporting" color="secondary">Buildings you open are saved.</Text>}
      {o.progress === null && o.left > 0 && <Button size={size} label={`Download whole campus, ${mb(o.left)}`} icon={<Download size={16} />} isDisabled={!o.online} onClick={saveAll} />}
      {o.msg && <Text type="supporting" color="secondary">{o.msg}</Text>}
    </>
  );
}

/** ?dev: the cache's build (Clear offline data is in dev/DevPanel.tsx). */
export const OfflineDev = ({ o }: { o: UIState["offline"] }) => (
  <Text type="supporting" color="secondary" hasTabularNumbers>{`Offline cache: ${o.version || "none"}, ${mb(o.bytes)}`}</Text>
);
