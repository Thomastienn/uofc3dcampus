import { Dialog } from "@astryxdesign/core/Dialog";
import { ProgressBar } from "@astryxdesign/core/ProgressBar";

/** A graphics change loads models: a modal over everything, Settings too, until it is done (auto quality waits too, settings/graphics.ts). */
export const Switching = ({ done }: { done: number | null }) => (
  <Dialog isOpen={done !== null} onOpenChange={() => {}} purpose="required" width={320} padding={4}>
    <ProgressBar label="Switching graphics…" value={(done ?? 1) * 100} hasValueLabel />
  </Dialog>
);
