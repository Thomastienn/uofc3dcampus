import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { ArrowLeft, Check, Flag, Share2, X } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";
import { readPhone } from "../quality";
import { report } from "../report/live";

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

function ShareButton({ title, query }: { title: string; query: string }) {
  const { said, copied, share } = useShare(title, query), label = said || "Share link";
  return <IconButton size={size} label={label} tooltip={label} variant="ghost" icon={copied ? <Check size={18} /> : <Share2 size={18} />} onClick={share} />;
}

/** Panel title, optional subtitle, back, share (a link's query), the panel's own action and close buttons. */
export const Header = ({ title, sub, onClose, back, share, action }: { title: string; sub?: string; onClose?: () => void; back?: () => void; share?: string; action?: ReactNode }) => (
  <HStack gap={2} vAlign="start">
    {back && <IconButton size={size} label="Back" icon={<ArrowLeft size={18} />} variant="ghost" onClick={back} />}
    <StackItem size="fill">
      <VStack gap={0.5}>
        <Heading level={2}>{title}</Heading>
        {sub && <Text color="secondary">{sub}</Text>}
      </VStack>
    </StackItem>
    {share && <ShareButton title={title} query={share} />}
    {action}
    <IconButton size={size} label="Report a problem" tooltip="Report a problem" icon={<Flag size={18} />} variant="ghost" onClick={() => report.open(title, share)} />
    {onClose && <IconButton size={size} label="Close" icon={<X size={18} />} variant="ghost" onClick={onClose} />}
  </HStack>
);
