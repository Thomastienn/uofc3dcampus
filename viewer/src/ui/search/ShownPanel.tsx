import { Button } from "@astryxdesign/core/Button";
import { HStack } from "@astryxdesign/core/HStack";
import { List } from "@astryxdesign/core/List";
import { Text } from "@astryxdesign/core/Text";
import { ToggleButton } from "@astryxdesign/core/ToggleButton";
import { VStack } from "@astryxdesign/core/VStack";
import { Check, Clock } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { findQuery } from "../../camera/link";
import { openAt, routeClock } from "../../campus/facts/hours/spotHours";
import { useLibraryHours } from "../../libraryhours/LibraryToday";
import { cutAway } from "../../map/places/cards/cutAway";
import { OpenNow, SpotItem, spotSub } from "../../map/places/cards/SpotItem";
import { notePlaces } from "../../route/start/recent";
import { Header, size } from "../Header";
import { actions, spotKey, ui, type Spot, type UIState } from "../store";
import { rowWords } from "./results";
import { studyOrder } from "./studyOrder";
import { useTop } from "../card/kept";
import { STUDY, titleOf } from "./topics";

/** Rows shown at first and added by each tap on Show more: there are some 800 washrooms. */
const ROWS = 20;
/** Rows a list was left at. */
const rows = new WeakMap<Spot[], number>();
/** The sheet opens down to this row, so the pins show above it. */
const PEEK = 1;

/** A topic's places (Shortcuts.tsx), or a search's (Show all on map), pinned all at once: its pins take clicks like tags; the spots
 *  listed too, nearest first, with whether each is open. Study spots go best first once the user's position is known.
 *  onReturn: to the card they were pinned from. */
export function ShownPanel({ shown: { q, spots, guess, open, best }, onReturn }: { shown: NonNullable<UIState["shown"]>; onReturn?: () => void }) {
  const { facts, dining, osm, leaveAt, gps } = ui.get(); // App draws this again on every change
  const hours = useLibraryHours(q === STUDY); // openAt takes them for the library's
  const [more, setMore] = useState(() => rows.get(spots) ?? ROWS), body = useRef<HTMLDivElement>(null);
  useEffect(() => void rows.set(spots, more));
  useTop(body, spots);
  const at = routeClock(), listed = open ?? spots, words = useMemo(() => rowWords(spots), [spots]);
  const here = actions.here(), ranks = q === STUDY && !best && !!here, { from } = spots.length ? cutAway(spotSub(spots[0])) : {};
  useEffect(() => {
    if (!ranks) return;
    let live = true;
    // listed again: opened before the position came, the rows' distances are from the map's centre
    studyOrder(actions.closest(q, true, true) as Spot[], here, at).then((o) => live && actions.showBest(o), (e) => console.warn("study spots stay nearest first", e));
    return () => void (live = false);
  }, [ranks, spots]); // not here: it is new on every fix, and rows must not move under a finger
  // the hours come in on their own time (facts, dining, osm)
  const [isOpen, known] = useMemo(() => {
    const states = spots.map((x) => openAt(x, at).state);
    return [spots.filter((_, i) => states[i] === "open"), states.some((x) => x !== "unknown")];
  }, [spots, facts, dining, osm, leaveAt, hours]);
  const clubs = spots.every((x) => "kind" in x && x.kind === "club"); // only their building's hours are known, not when someone is in: no word of them
  return (
    <VStack gap={2} ref={body}>
      <VStack gap={2} data-peek>
        <Header title={titleOf(q)} sub={`${spots.length} ${guess ? "guesses" : "found"} · ${best ? "best now first" : from ? `distances from ${from}` : gps.fixed ? "nearest first" : "distances from the map's centre"}`} back={onReturn} onClose={actions.clearShown} share={findQuery({ q, guess })} />
        {known && !clubs && <HStack>
          <ToggleButton size={size} label="Open now" className="ui-filter" icon={<Clock size={16} />} pressedIcon={<Check size={16} />} isPressed={!!open} onPressedChange={(on) => (setMore(ROWS), actions.showOpen(on ? isOpen : null))}>{`Open now · ${isOpen.length}`}</ToggleButton>
        </HStack>}
      </VStack>
      <List density="compact">
        {listed.slice(0, more).map((x, i) => {
          const own = openAt(x, at), said = "kind" in x ? own : { ...own, building: false }; // a washroom has no hours but its building's
          return <SpotItem key={spotKey(x)} r={x} {...words(x)} data-peek={i === Math.min(PEEK, listed.length - 1) ? "open" : undefined}
            status={!clubs && said.state !== "unknown" && <OpenNow open={said} at={at} />} onPick={() => (notePlaces([x]), actions.pickRoom(x))} />;
        })}
      </List>
      {!listed.length && <Text color="secondary" data-peek="open">None is open now.</Text>}
      {listed.length > more && <Button size={size} label={`Show more (${listed.length - more})`} onClick={() => setMore(more + ROWS)} />}
    </VStack>
  );
}
