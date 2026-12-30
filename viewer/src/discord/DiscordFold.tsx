// The Discord servers of a class on its course's card: those students added for the term, and a field to add one (keep.ts checks it with Discord).
import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { List, ListItem } from "@astryxdesign/core/List";
import { MoreMenu } from "@astryxdesign/core/MoreMenu";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { Ellipsis, Flag, MessagesSquare } from "lucide-react";
import { useEffect, useState } from "react";
import { month } from "../notes/text";
import { Fold } from "../ui/card/Fold";
import { size } from "../ui/Header";
import { joinUrl, type Added, type Server } from "./text";

/** Discord's own page on its Student Hubs: a hub itself opens only inside Discord, for a university email. */
const HUB = "https://support.discord.com/hc/en-us/articles/4406046651927-Discord-Student-Hubs-FAQ";
const LOST = "That did not go through. Try again.";

/** What the Worker answers, or what it says is wrong. */
const send = (body: unknown): Promise<{ error: string } | Added> =>
  fetch("/api/discords", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body), signal: AbortSignal.timeout(20e3) }).then((r) => r.json()).catch(() => ({ error: LOST }));

/** Keyed by the term it is for. */
export function DiscordFold({ course, term }: { course: string; term: string }) {
  /** undefined: loading; null: it did not load. */
  const [servers, setServers] = useState<Server[] | null>();
  const [link, setLink] = useState(""), [sending, setSending] = useState(false), [said, setSaid] = useState(""), [wrong, setWrong] = useState("");
  useEffect(() => {
    const gone = new AbortController();
    fetch(`/api/discords?${new URLSearchParams({ course, term })}`, { signal: gone.signal, priority: "low" }).then((r) => (r.ok ? r.json() : null)).catch(() => null)
      .then((s) => gone.signal.aborted || setServers(s));
    return () => gone.abort();
  }, [course, term]);
  const add = async () => {
    if (!link.trim() || sending) return;
    setSending(true);
    const got = await send({ course, term, link });
    setSending(false), setWrong("error" in got ? got.error : ""), setSaid("error" in got ? "" : got.held ? "Thanks. It shows here once we have checked it by hand." : "Added. Everyone who opens this course sees it.");
    if ("error" in got) return;
    setLink("");
    if (!got.held) setServers((s) => [...(s ?? []).filter((x) => x.n !== got.server.n), got.server]);
  };
  const report = async (n: number) => { const got = await send({ n }); setSaid(""); if ("error" in got) setWrong(got.error); else setServers((s) => s?.filter((x) => x.n !== n)); };
  return (
    <Fold value="discord" icon={MessagesSquare} hue="purple" title="Class Discord"
      hint={servers === null ? "Could not load" : servers && (servers.length ? `${servers.length} ${servers.length === 1 ? "server" : "servers"}, added by students` : "None added yet. Know one?")}>
      <VStack gap={3} paddingBlock={2}>
        {servers === null && <Text color="secondary">Could not load the servers. Check your connection, then open the course again.</Text>}
        {!!servers?.length && (
          <VStack gap={1}>
            <List density="compact" edge="flush" hasDividers>
              {servers.map((s) => (
                <ListItem key={s.n} label={<Link href={joinUrl(s.code)} isExternalLink>{s.name}</Link>} description={`${s.members.toLocaleString("en-CA")} ${s.members === 1 ? "member" : "members"} · added ${month(s.day)}`}
                  endContent={<MoreMenu size={size} alignment="end" label={`Options for ${s.name}`} icon={<Ellipsis size={16} color="var(--color-icon-secondary)" />} items={[{ label: "Report", icon: <Flag size={16} />, onClick: () => void report(s.n) }]} />} />
              ))}
            </List>
            <Text type="supporting">Students run these. The university does not, and we have not looked inside.</Text>
          </VStack>
        )}
        <VStack gap={1}>
          <HStack gap={2} vAlign="start">
            <StackItem size="fill"><TextInput size={size} width="100%" label="Discord invite link" isLabelHidden placeholder="discord.gg/…" value={link} onChange={(t) => (setLink(t), setWrong(""), setSaid(""))} onEnter={() => void add()} enterKeyHint="send"
              status={wrong ? { type: "error", message: wrong } : undefined} /></StackItem>
            {/* else a long error takes a pixel off it, and its label is cut */}
            <StackItem><Button variant={link ? "primary" : "secondary"} size={size} label="Add" isLoading={sending} isDisabled={!link.trim()} onClick={() => void add()} /></StackItem>
          </HStack>
          <Text type="supporting" role="status">{said || "Add only a server that anyone in the class may join. Set its invite to never expire."}</Text>
        </VStack>
        <Text type="supporting">More may be in <Link href={HUB} isExternalLink>Discord's Student Hub</Link>, which opens with your UCalgary email.</Text>
      </VStack>
    </Fold>
  );
}
