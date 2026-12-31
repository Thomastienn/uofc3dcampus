// The one thing Meet in the middle asks, over the whole screen of a phone: share your location. Whoever starts one is asked, and whoever
// opens its link. A name is welcome, not needed. A place picked by hand stands in where the phone cannot say, or where someone will be.
import { Button } from "@astryxdesign/core/Button";
import { Dialog } from "@astryxdesign/core/Dialog";
import { Heading } from "@astryxdesign/core/Heading";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { List } from "@astryxdesign/core/List";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { Eye, LocateFixed, MapPinOff, Timer, X, type LucideIcon } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { HitItem } from "../../map/places/cards/SpotItem";
import { FactRow } from "../../ui/card/FactRow";
import { size } from "../../ui/Header";
import { norm, nothingMatches } from "../../ui/search/results";
import { actions, hitKey, ui, type Hit } from "../../ui/store";
import { whereNow } from "./beacon";
import { colour, meet, type MeetState } from "./live";
import { myName } from "./share";
import { MAX_PEOPLE, NAME_MAX } from "./room/talk";
import { Who } from "./Who";

/** Rows of a search: past these, more letters find it sooner than a scroll. */
const ROWS = 12;
/** ms: a first fix can be hundreds of metres off, and gets better in this time or not at all. */
const WAIT = 12_000;

export function MeetAsk({ m, narrow }: { m: MeetState; narrow: boolean }) {
  const open = m.ask && (!m.id || !!m.news);
  return (
    <Dialog isOpen={open} onOpenChange={(o) => !o && meet.setAsk(false)} purpose="form" aria-label="Meet in the middle" variant={narrow ? "fullscreen" : "standard"} width="26rem" padding={5}>
      {open && <Question m={m} />}
    </Dialog>
  );
}

function Question({ m }: { m: MeetState }) {
  const { gps } = useSyncExternalStore(ui.subscribe, ui.get);
  const [name, setName] = useState(myName), [asked, setAsked] = useState(false), [failed, setFailed] = useState(false), [byHand, setByHand] = useState(false);
  // after the tap: the first fix good enough goes out, on campus or not
  const now = asked ? whereNow() : undefined, blocked = asked && !!gps.msg && !gps.on;
  useEffect(() => {
    if (now !== undefined) meet.share(name);
    else if (blocked) setAsked(false), setFailed(true);
  }, [now === undefined, blocked]);
  useEffect(() => {
    if (!asked) return;
    const t = setTimeout(() => (setAsked(false), setFailed(true)), WAIT);
    return () => clearTimeout(t);
  }, [asked]);
  function share() {
    if (whereNow() !== undefined) return meet.share(name);
    setFailed(false), setAsked(true);
    actions.findMe();
  }
  const people = m.news?.people ?? [], full = people.length >= MAX_PEOPLE, host = people[0];
  return (
    <VStack gap={5}>
      <HStack gap={2} vAlign="start">
        <StackItem size="fill">
          <Heading level={1} className="ui-ask" tabIndex={-1} data-autofocus="dialog-title">{!m.id ? "Meet in the middle" : host?.name ? `${host.name} wants to meet` : "Your friends want to meet"}</Heading>
        </StackItem>
        <IconButton size={size} label="Close" icon={<X size={18} />} variant="ghost" onClick={() => meet.setAsk(false)} />
      </HStack>
      {m.id ? !!people.length && <HStack gap={1} vAlign="center" wrap="wrap">{people.map((p) => <Who key={p.n} p={p} />)}<Text color="secondary">{people.length === 1 ? "is on the map" : "are on the map"}</Text></HStack>
        : <Picture />}
      {full ? <Text role="status">{`This meeting is full: ${MAX_PEOPLE} people share already. You can still watch.`}</Text> : byHand ? <PickPlace name={name} /> : (
        <VStack gap={3}>
          <TextInput size={size} width="100%" label="Your name" isOptional value={name} onChange={(v) => setName(v.slice(0, NAME_MAX))} />
          <Button size={size} label={asked ? "Finding location…" : "Share my location"} width="100%" variant="primary" icon={<LocateFixed size={18} />} isDisabled={asked} onClick={share} />
          {failed && <Text role="status">{gps.msg && !gps.on ? gps.msg : "Your phone is not sure where you are."}</Text>}
          <VStack gap={1}>
            {SEEN.map(([icon, say]) => <FactRow key={say} icon={icon}><Text color="secondary">{say}</Text></FactRow>)}
          </VStack>
          <Button size={size} width="100%" variant={failed ? "secondary" : "ghost"} label="Pick a place instead" onClick={() => setByHand(true)} />
        </VStack>
      )}
    </VStack>
  );
}

/** What Meet does, in the map's own signs: everyone's way in their colour, about as long, to one pin. You are the blue dot, as on the map. */
const FROM: [x: number, y: number, way: string, minutes: string, n: number][] = [
  [34, 108, "M34 108H98L166 74", "5 min", 0], [288, 104, "M288 104L230 96L166 74", "5 min", 2], [262, 24, "M262 24L220 44L166 74", "4 min", 3],
];
const YOU = "#1d4ed8"; // walker blue (DESIGN.md), as here.ts draws it

function Picture() {
  return (
    <svg viewBox="0 0 320 136" className="ui-meet-picture" role="img" aria-label="Friends in three places, each with a way of about the same length to one place in the middle">
      <rect width="320" height="136" rx="12" className="lawn" />
      <path className="path" d="M-4 108H98L166 74L230 96L324 108M262 -4V24L166 74L120 -4M98 108L88 140M230 96L214 140" />
      <path className="hall" d="M14 22h62v44H50v22H14ZM118 100h66v30h-66ZM184 8h42v22h-42ZM252 48h54v32h-54ZM128 46h40v18h-40Z" />
      {FROM.map(([, , way, , n]) => <path key={n} className="edge" d={way} />)}
      {FROM.map(([, , way, , n]) => <path key={n} className="way" d={way} stroke={n ? colour(n) : YOU} />)}
      {FROM.map(([x, y, , minutes, n]) => (
        <g key={n} transform={`translate(${x} ${y})`}>
          <circle r="11" className="disc" fill={n ? colour(n) : YOU} />
          {!!n && <text y="4" fill="#fff">{n}</text>}
          <g transform={y > 60 ? "translate(0 -25)" : "translate(-38 -4)"}><rect x="-21" y="-9" width="42" height="18" rx="9" className="tag-back" /><text y="4" className="minutes">{minutes}</text></g>
        </g>
      ))}
      <path className="pin" d="M166 74l-6 -7h12Z" />
      <rect className="pin" x="126" y="45" width="80" height="23" rx="11.5" />
      <text x="166" y="61" className="pin-word">Meet here</text>
    </svg>
  );
}

/** Who sees what, before anyone shares. */
const SEEN: [LucideIcon, string][] = [
  [Eye, "Anyone with the link sees you move"], [Timer, "Until you stop, 2 hours at most"], [MapPinOff, "Off campus, only that you are away"],
];

/** Where the phone cannot say: a building, room or place, which does not move with its person. */
function PickPlace({ name }: { name: string }) {
  const [q, setQ] = useState(""), dq = useDeferredValue(q), [miss, setMiss] = useState(false);
  const hits = useMemo(() => (norm(dq) ? actions.search(dq).slice(0, ROWS) : []), [dq]);
  async function pick(h: Hit) {
    const at = await actions.standAt(h).catch(() => null);
    if (at) meet.share(name, { x: at.x, z: at.z, floor: at.floorId === "outdoor" ? null : at.floorId, still: true });
    else setMiss(true);
  }
  return (
    <VStack gap={3}>
      <TextInput size={size} width="100%" label="Where are you, or will you be?" type="search" startIcon="search" hasClear hasAutoFocus placeholder="Building, room or place" value={q} onChange={(v) => (setQ(v), setMiss(false))} />
      {miss && <Text role="status">That place is not on the map yet. Pick another one near you.</Text>}
      {!!norm(q) && (nothingMatches(q, dq, hits.length) ? <Text color="secondary" role="status">No matches. Try a building or a room number.</Text>
        : <List density="compact" edge="flush">{hits.map((h) => <HitItem key={hitKey(h)} h={h} onPick={() => void pick(h)} />)}</List>)}
    </VStack>
  );
}
