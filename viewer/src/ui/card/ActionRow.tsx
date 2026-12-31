// What can be done with the thing on a card, in one row: an icon each over a short word, the main one filled.
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import type { LucideIcon } from "lucide-react";
import "./card.css";

/** label: one or two short words, as five share a phone's width; hint: the tooltip that says it in full. href: for one that opens a page, a mail or a call instead. */
export type Action = { label: string; icon: LucideIcon; hint?: string } & ({ onClick: () => void; href?: undefined } | { href: string; onClick?: undefined });

/** The first is the main one. Falsy ones are left out, so a card can list `cond && {...}`. */
export function ActionRow({ actions }: { actions: (Action | false | null | undefined)[] }) {
  return (
    <HStack gap={0} className="ui-actions" data-peek>
      {actions.filter((a) => !!a).map(({ label, icon: Icon, onClick, hint, href }, i) => (
        <Button key={label} label={label} tooltip={hint} variant="ghost" className="ui-action" data-main={i === 0 || undefined}
          icon={<span className="ui-action-icon"><Icon size={20} /></span>} onClick={onClick} href={href} {...(href?.startsWith("http") && { target: "_blank", rel: "noopener noreferrer" })} />
      ))}
    </HStack>
  );
}
