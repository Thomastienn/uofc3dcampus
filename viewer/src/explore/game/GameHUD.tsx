import { Button } from "@astryxdesign/core/Button";
import { Card } from "@astryxdesign/core/Card";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { List, ListItem } from "@astryxdesign/core/List";
import { Spinner } from "@astryxdesign/core/Spinner";
import { Text } from "@astryxdesign/core/Text";
import { VStack } from "@astryxdesign/core/VStack";
import { ArrowLeft, MapPin, Undo2 } from "lucide-react";
import { useEffect, useState } from "react";
import { ShareButton, size, touch } from "../../ui/Header";
import { Joystick } from "../controls/ExplorerHUD";
import type { Explorer } from "../explore";
import { GuessCard, placeOf } from "./GuessCard";
import { game as play, total, type Game } from "./live";
import { FULL, gameQuery, metres, points, ROUNDS } from "./rounds";
import "./game.css";

const n = (v: number) => v.toLocaleString("en-CA");

/** Explore's controls while "Where am I?" is on: how to walk, the round and the guess, and nothing that names a place until it is guessed. */
export default function GameHUD({ game, walk, narrow }: { game: Game; walk: Explorer; narrow: boolean }) {
  const { round, guesses, moving, lost } = game, mobile = touch || narrow;
  const [map, setMap] = useState(false), over = round === ROUNDS;
  useEffect(() => setMap(false), [round, game.seed]);
  useEffect(() => {
    if (!map) return;
    document.exitPointerLock?.();
    function escape(e: KeyboardEvent) {
      if (e.key !== "Escape" || guesses.length > round) return;
      e.stopPropagation();
      setMap(false);
    }
    addEventListener("keydown", escape, true);
    return () => removeEventListener("keydown", escape, true);
  }, [map, guesses.length > round]);
  return <>
    <Card className="game-top" elevation="med" padding={1}>
      <HStack gap={2} vAlign="center">
        <IconButton label="Leave the game" tooltip="Leave the game" size={size} variant="ghost" icon={<ArrowLeft size={18} />} onClick={play.leave} />
        <VStack gap={0}>
          <Text weight="bold">{over ? "Where am I?" : `Where am I? Round ${round + 1} of ${ROUNDS}`}</Text>
          {!over && <Text type="supporting" color="secondary">Walk around, then mark on the map where you started.</Text>}
          {!over && !mobile && <Text type="supporting" color="secondary">{walk.looking ? "Esc frees the mouse for the buttons." : "Walk with W A S D, drag to look around."}</Text>}
        </VStack>
      </HStack>
    </Card>
    {mobile && !map && !over && <Joystick game={walk} />}
    {!over && !map && (moving ? <Card className="game-wait" elevation="med" padding={3}><HStack gap={2} vAlign="center"><Spinner size="sm" /><Text role="status">Taking you to the next spot…</Text></HStack></Card>
      : lost ? <Card className="game-wait" elevation="med" padding={3}><VStack gap={2}>
        <Text role="alert">This spot did not load. Check your connection.</Text>
        <Button size="lg" variant="primary" label="Try again" onClick={() => void play.drop()} />
      </VStack></Card>
      : <HStack className="game-actions" gap={2}>
        <Card elevation="med" padding={0}><IconButton label="Back to where you started" tooltip="Back to where you started" size="lg" variant="ghost" icon={<Undo2 size={18} />} onClick={() => void play.drop()} /></Card>
        <Button size="lg" elevation="high" variant="primary" label="Guess" icon={<MapPin size={18} />} onClick={() => setMap(true)} />
      </HStack>)}
    {map && !over && <GuessCard key={round} game={game} land={walk.land} close={() => setMap(false)} />}
    {over && <Total game={game} land={walk.land} />}
  </>;
}

function Total({ game, land }: { game: Game; land: Explorer["land"] }) {
  const { spots, guesses, best, seed } = game, sum = total(game);
  return <Card className="game-total" elevation="high" padding={4}>
    <VStack gap={3}>
      <VStack gap={0}>
        <Text type="large" weight="bold" role="status">{`${n(sum)} of ${n(ROUNDS * FULL)} points`}</Text>
        <Text color="secondary">{best === null ? "Your first score, kept on this device." : sum > best ? `A new best. It was ${n(best)}.` : `Your best is ${n(best)}.`}</Text>
      </VStack>
      <List density="compact" edge="flush">
        {spots.map((s, i) => {
          const m = metres(s, guesses[i]);
          return <ListItem key={i} label={placeOf(land, s)} description={`${n(m)} m off`} endContent={<Text weight="bold" hasTabularNumbers>{n(points(m))}</Text>} />;
        })}
      </List>
      <VStack gap={2}>
        <Button size="lg" variant="primary" label="Play again" onClick={() => void play.start()} />
        <ShareButton wide="Send a friend these five spots" title="Where am I? on campus" query={gameQuery(seed)} />
      </VStack>
    </VStack>
  </Card>;
}
