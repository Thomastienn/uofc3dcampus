// Words we worked out and no source states: dashes on exactly those words, so what stands beside them reads as fact.
import { Popover } from "@astryxdesign/core/Popover";
import { Text } from "@astryxdesign/core/Text";
import { VisuallyHidden } from "@astryxdesign/core/VisuallyHidden";
import { VStack } from "@astryxdesign/core/VStack";
import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import "./card.css";

/** children: the guessed words and nothing else. icon: draws them as a dashed pill and says what kind of thing is guessed (a pin: where, a clock: when);
 *  without it they are underlined. what, why: what a tap says; none inside something that is tapped itself, such as a Fold's line or a row. */
export function Guess({ icon: Icon, what, why, children }: { icon?: LucideIcon; children: ReactNode } & ({ what: string; why: string } | { what?: undefined; why?: undefined })) {
  const words = <>{Icon && <Icon size={14} aria-hidden />}<span>{children}<VisuallyHidden>{" (a guess)"}</VisuallyHidden></span></>;
  const look = { className: "ui-guess", "data-pill": Icon ? "" : undefined };
  if (!what) return <span {...look}>{words}</span>;
  return (
    <Popover label={what} width="17rem" content={<VStack gap={1}><Text weight="semibold">{what}</Text><Text>{why}</Text></VStack>}>
      {(trigger) => <button type="button" {...look} {...trigger}>{words}</button>}
    </Popover>
  );
}
