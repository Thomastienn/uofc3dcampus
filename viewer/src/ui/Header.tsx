import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { ArrowLeft, Check, Ellipsis, Flag, Share2, X, type LucideIcon } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { readPhone } from "../quality";
import { report } from "../report/live";
import { Apart } from "./later/Apart";
import { CardMenu } from "./later/parts";

export const touch = readPhone(location.search) ?? matchMedia("(pointer: coarse)").matches;
/** Finger-sized controls (44 px targets) on phones and touch screens. */
export const size = touch || matchMedia("(max-width: 640px)").matches ? "lg" : "md";

const COPIED = "Link copied";

/** Shares this page with `query` (camera/link.ts) for a URL: the device's share sheet where the browser has one, else
 *  the link is copied. said: what came of it, for a moment, for the button to say. share: whether it went out. */
export function useShare(title: string, query: string, text = `${title} on the UofC Map`) {
  const [said, setSaid] = useState("");
  useEffect(() => {
    if (!said) return;
    const t = setTimeout(() => setSaid(""), 2000);
    return () => clearTimeout(t);
  }, [said]);
  const url = location.origin + location.pathname + query;
  const copy = () => (navigator.clipboard?.writeText(url) ?? Promise.reject()).then(() => (setSaid(COPIED), true), () => (setSaid("Could not copy the link"), false));
  // a cancelled share sheet says nothing; a refused one copies instead
  const share = (): Promise<boolean> => (navigator.share ? navigator.share({ title, text, url }).then(() => true, (e) => (e?.name === "AbortError" ? false : copy())) : copy());
  return { said, copied: said === COPIED, share };
}

/** A line of a card's menu. */
export interface MenuLine { label: string; icon: LucideIcon; onClick: () => void }

/** Panel title, one line under it, back, the panel's own action, close, and a menu of what is seldom needed: `more`, then share (a link's query) and report. */
export function Header({ title, sub, onClose, back, share, action, more = [] }: { title: string; sub?: string; onClose?: () => void; back?: () => void; share?: string; action?: ReactNode; more?: (MenuLine | false | null | undefined)[] }) {
  const { said, copied, share: send } = useShare(title, share ?? ""), [asked, setAsked] = useState(false);
  const lines: MenuLine[] = [...more.filter((m) => !!m), ...(share ? [{ label: "Share link", icon: Share2, onClick: () => void send() }] : []), { label: "Report a problem", icon: Flag, onClick: () => report.open(title, share) }];
  const menu = { size, label: said || "More options", icon: copied ? <Check size={18} /> : <Ellipsis size={18} /> } as const;
  return (
    <HStack gap={2} vAlign="start">
      {back && <IconButton size={size} label="Back" icon={<ArrowLeft size={18} />} variant="ghost" onClick={back} />}
      <StackItem size="fill">
        <VStack gap={0.5}>
          <Heading level={2} tabIndex={-1}>{title}</Heading>
          {(sub || said) && <Text color="secondary" role={said ? "status" : undefined}>{said || sub}</Text>}
        </VStack>
      </StackItem>
      {action}
      <Apart when={asked} onFail={() => setAsked(false)} fallback={<IconButton {...menu} tooltip={menu.label} variant="ghost" aria-haspopup="menu" aria-expanded={false} onClick={() => setAsked(true)} />}>
        <CardMenu {...menu} items={lines.map(({ icon: Icon, ...line }) => ({ ...line, icon: <Icon size={16} /> }))} />
      </Apart>
      {onClose && <IconButton size={size} label="Close" icon={<X size={18} />} variant="ghost" onClick={onClose} />}
    </HStack>
  );
}
