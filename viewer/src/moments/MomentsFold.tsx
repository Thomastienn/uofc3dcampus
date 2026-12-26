// Moments on the card of a place, room or building: what happened to people there, and a tap to say it happened to you too.
import { HStack } from "@astryxdesign/core/HStack";
import { Text } from "@astryxdesign/core/Text";
import { ToggleButton } from "@astryxdesign/core/ToggleButton";
import { VStack } from "@astryxdesign/core/VStack";
import { Heart } from "lucide-react";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Fold } from "../ui/card/Fold";
import { size } from "../ui/Header";
import { keyOf, type Where } from "./find";
import { byPlace, label, say, WHATS, whenSay, type What } from "./list";
import { moments, today } from "./live";
import "./moments.css";

export function MomentsFold({ of }: { of: Where }) {
  const { rows, failed } = useSyncExternalStore(moments.subscribe, moments.get), [lost, setLost] = useState(false), place = keyOf(of);
  useEffect(() => void moments.load(), []);
  if (!place) return null;
  const here = byPlace((rows ?? []).filter((r) => r.place === place))[0]?.[1] ?? [], last = here.map((r) => r.day).sort().at(-1);
  const tap = (what: What) => void moments.toggle(place, what).then((ok) => setLost(!ok));
  return (
    <Fold value="moments" icon={Heart} hue="pink" title="Moments" hint={here.length ? say(here[0], moments.isMine(place, here[0].what)) : "Did something happen to you here?"}>
      {!rows ? <Text color="secondary">{failed ? "Could not load the moments." : "Loading…"}</Text> : (
        <VStack gap={2}>
          <HStack gap={size === "lg" ? 2 : 1} wrap="wrap">
            {WHATS.map(({ id }) => {
              const n = here.find((r) => r.what === id)?.n;
              return <ToggleButton key={id} size={size} className="ui-moment" label={n ? `${label(id)} · ${n}` : label(id)} isPressed={moments.isMine(place, id)} onPressedChange={() => tap(id)} />;
            })}
          </HStack>
          {lost && <Text role="alert">Could not save that. Check your connection and try again.</Text>}
          <Text type="supporting">{`${last ? `Left by people who use this map, the latest ${whenSay(last, today())}. ` : ""}Tap what happened to you, and again to take it back. Only the place, the phrase and the day are kept, never who.`}</Text>
        </VStack>
      )}
    </Fold>
  );
}
