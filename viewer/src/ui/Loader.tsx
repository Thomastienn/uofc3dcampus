import { Card } from "@astryxdesign/core/Card";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { ChevronRight, Lightbulb } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { size } from "./Header";
import type { UIState } from "./store";
import { TIPS } from "./tips";
import "./loader.css";

/** A corridor-like route from the start ring to the destination pin; the orange line draws along it as buildings load. */
const ROUTE = "M10 34 H96 V14 H200 V28 H306";
const FADE_MS = 400;

/** A random tip other than `not`. */
const pick = (not = -1) => {
  let i;
  do i = Math.floor(Math.random() * TIPS.length);
  while (i === not && TIPS.length > 1);
  return i;
};

/** Loading screen: a light wash over the map (which stays visible and pannable) and a card with the route drawing in
 * with building progress and a feature tip. Fades out once every building is in. */
export function Loader({ boot }: { boot: UIState["boot"] }) {
  const [shown, setShown] = useState(true);
  const [tip, setTip] = useState(() => pick());
  const last = useRef(boot);
  if (boot) last.current = boot;
  useEffect(() => {
    if (boot) return;
    const t = setTimeout(() => setShown(false), FADE_MS);
    return () => clearTimeout(t);
  }, [!boot]);
  useEffect(() => {
    const t = setInterval(() => setTip((i) => pick(i)), 7000);
    return () => clearInterval(t);
  }, [tip]); // a tap on Next restarts the wait
  if (!shown) return null;

  const { done, total } = last.current!;
  const p = boot ? (total ? done / total : 0) : 1;
  return (
    <>
      <div className="ui-boot-scrim" data-leaving={!boot || undefined} />
      <Card elevation="med" padding={4} className="ui-boot" data-leaving={!boot || undefined}>
        <VStack gap={3}>
          <svg className="ui-boot-route" viewBox="0 0 316 44" role="progressbar" aria-label="Loading buildings"
            aria-valuemin={0} aria-valuemax={total} aria-valuenow={done}>
            <path className="ui-boot-track" d={ROUTE} />
            <path className="ui-boot-line" d={ROUTE} pathLength={1} style={{ strokeDashoffset: 1 - p }} />
            <circle className="ui-boot-start" cx={10} cy={34} r={5} />
            <circle className="ui-boot-end" cx={306} cy={28} r={7} />
          </svg>
          <HStack gap={2} vAlign="center">
            <StackItem size="fill"><Text weight="semibold">Loading campus</Text></StackItem>
            {total > 0 && <Text color="secondary" hasTabularNumbers>{done} of {total} buildings</Text>}
          </HStack>
          <HStack gap={2} vAlign="center">
            <Lightbulb size={18} className="ui-boot-bulb" aria-hidden />
            <StackItem size="fill"><Text color="secondary">{TIPS[tip]}</Text></StackItem>
            <IconButton size={size} label="Next tip" icon={<ChevronRight size={18} />} variant="ghost" onClick={() => setTip((i) => pick(i))} />
          </HStack>
        </VStack>
      </Card>
    </>
  );
}
