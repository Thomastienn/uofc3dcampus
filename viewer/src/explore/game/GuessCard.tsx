import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { Minus, Plus, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { size } from "../../ui/Header";
import { useMapTouch } from "../controls/mapTouch";
import { STEP } from "../controls/Navigator";
import type { Explorer } from "../explore";
import type { NorthMap } from "../minimap";
import type { Point } from "../motion";
import { halls } from "../places";
import { outlook } from "./fair";
import { guessMap } from "./guessMap";
import { game as play, type Game } from "./live";
import { metres, points, ROUNDS, type Drop } from "./rounds";

/** Where a round started, in words: the hall, else the nearest building with a name. */
export function placeOf({ campus, grid }: Explorer["land"], spot: Drop): string {
  if (spot.hall) return `Inside ${campus.get(spot.hall)?.name ?? spot.hall}: ${halls[spot.hall].hint}`;
  const near = outlook(grid, spot).flatMap((s) => (s && campus.get(s.code) ? [s] : [])).sort((a, b) => a.m - b.m)[0];
  return near ? `Beside ${campus.get(near.code)!.name} (${near.code})` : "On a campus path";
}

/** m an arrow key moves the mark, and with Shift. */
const NUDGE = 5, LEAP = 50;
const WAYS: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };

/** The plain map to mark the guess on; once made, how far off it was and what the spot is called. */
export function GuessCard({ game, land, close }: { game: Game; land: Explorer["land"]; close(): void }) {
  const { round, frame } = game, spot = game.spots[round], done = game.guesses[round];
  const canvas = useRef<HTMLCanvasElement>(null), map = useRef<NorthMap | null>(null);
  const [pin, setPin] = useState<Point | null>(null), now = useRef(pin);
  now.current = pin;
  useEffect(() => {
    const el = canvas.current!, drawn = map.current = guessMap(el, land, frame, () => now.current, done && spot);
    const sized = new ResizeObserver(() => drawn.draw(0, 0, 0)); // and once at the start
    sized.observe(el);
    return () => sized.disconnect();
  }, [!!done]);
  useEffect(() => map.current?.again(), [pin]);
  const touched = useMapTouch(canvas, () => map.current, (u, v) => { if (!done) setPin(map.current!.pick(u, v)); });
  const off = done && metres(spot, done);
  function keys(e: React.KeyboardEvent) {
    const way = WAYS[e.key];
    if (!way || done) return;
    e.preventDefault();
    e.stopPropagation(); // the walker stays put
    const by = e.shiftKey ? LEAP : NUDGE, at = pin ?? map.current!.pick(0.5, 0.5);
    setPin(pin ? { x: at.x + way[0] * by, z: at.z + way[1] * by } : at);
  }
  return <Card className="explore-atlas game-guess" padding={2} elevation="high">
    <VStack gap={2}>
      {off === undefined ? <HStack vAlign="center" hAlign="between" gap={1}>
        <Text weight="bold">Tap where you started</Text>
        <IconButton size={size} label="Close the map" icon={<X size={18} />} variant="ghost" onClick={close} />
      </HStack> : <VStack gap={0}>
        <Text type="large" weight="bold" role="status">{`${off.toLocaleString("en-CA")} m off: ${points(off).toLocaleString("en-CA")} points`}</Text>
        <Text>{placeOf(land, spot)}</Text>
        <Text type="supporting" color="secondary">A round is worth 1,000 points, less 2 for every metre you are off.</Text>
      </VStack>}
      <VStack className="game-map" gap={0}>
        <canvas ref={canvas} role="img" tabIndex={0} aria-label={done ? "Map of your guess and where you started" : "Plain campus map, north up. Tap it, or move the mark with the arrow keys."}
          onKeyDown={keys} {...touched} />
        {!done && <Card className="game-zoom" elevation="low" padding={0}>
          <VStack gap={0}>
            <IconButton size={size} variant="ghost" label="Zoom map in" icon={<Plus size={16} />} onClick={() => map.current?.zoom(STEP)} />
            <IconButton size={size} variant="ghost" label="Zoom map out" icon={<Minus size={16} />} onClick={() => map.current?.zoom(1 / STEP)} />
          </VStack>
        </Card>}
      </VStack>
      {done ? <Button size="lg" variant="primary" label={round + 1 < ROUNDS ? "Next round" : "See your total"} onClick={play.next} />
        : <Button size="lg" variant="primary" label="This is where I started" isDisabled={!pin} onClick={() => pin && play.guess(pin)} />}
    </VStack>
  </Card>;
}
