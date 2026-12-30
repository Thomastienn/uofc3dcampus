// The card a place or a route was opened from (a course, someone of the staff, a list of clubs), so that Back from it leads there again.
import { useEffect, useRef, useState } from "react";
import { actions, spotKey, type UIState } from "./store.ts";

/** What is picked on the map: the place's card shows over the pins' list, and that over the building's card. */
export type Selected = Pick<UIState, "place" | "shown" | "building">;

/** cards: those open when `to` was opened; before: what was picked under them; outer: where that was opened from. */
export interface CameFrom<Cards> { cards: Cards; before: Selected; to: Selected; outer: CameFrom<Cards> | null }

const top = ({ place, shown, building }: Selected) => (place ? spotKey(place) : shown ? `shown/${shown.q}` : building && `building/${building.id}`);

/** Something was opened between the two, not only closed, listed in another order or shown on another floor. */
export const opens = (was: Selected, now: Selected) =>
  (!!now.place && now.place !== was.place) || (!!now.shown && now.shown.q !== was.shown?.q) || (!!now.building && now.building !== was.building);

/** Back leads to the cards: what was opened from them is on top, or the building of the room that was. */
export const leadsBack = ({ to }: CameFrom<unknown>, now: Selected) =>
  top(now) === top(to) || (!now.place && !now.shown && !!now.building && now.building.id === to.building?.id);

/** What was opened from the cards is still there, maybe under more: another room of the building, a pin of the list. */
export const holds = (from: CameFrom<unknown>, now: Selected) =>
  leadsBack(from, now) || (!!now.building && now.building.id === from.to.building?.id) || (!!now.shown && now.shown.q === from.to.shown?.q);

/** Nothing was opened since but what is picked again: a route closed over it leads back to its cards. */
export const same = (was: Selected, now: Selected) => top(was) === top(now);

/** Back from what was opened from a card, while something was, and how to forget the cards. cards: those open now, null for none; show: opens them again, null closes them all. */
export function useCameFrom<Cards>({ place, shown, building }: Selected, routed: boolean, cards: Cards | null, show: (cards: Cards | null) => void): [back: (() => void) | undefined, forget: () => void] {
  const [from, setFrom] = useState<CameFrom<Cards> | null>(null), now: Selected = { place, shown, building };
  /** What was picked before the last change, and whether that change is this Back's own. */
  const was = useRef(now), ours = useRef(false);
  /** The cards a route opened over, with what was picked and where that came from: closing the route opens them again. */
  const under = useRef<{ cards: Cards | null; picked: Selected; from: CameFrom<Cards> | null } | null>(null), on = useRef(routed);
  useEffect(() => {
    const before = was.current, turned = on.current !== routed, u = under.current;
    was.current = now;
    on.current = routed;
    if (turned) under.current = routed ? { cards, picked: before, from } : null;
    if (ours.current) return void (ours.current = false);
    if (turned && !routed && u && same(u.picked, now)) return setFrom(u.from), show(u.cards); // else something was opened meanwhile: that stays
    setFrom(cards && opens(before, now) ? { cards, before, to: now, outer: from } : from && holds(from, now) ? from : null);
    show(null);
  }, [place, building, routed, shown]);
  return [from && leadsBack(from, now) ? () => {
    const { before } = from;
    ours.current = true;
    if (before.shown?.q !== shown?.q) before.shown ? actions.showAll(before.shown.q, before.shown.guess) : actions.clearShown();
    before.place ? actions.pickRoom(before.place) : actions.selectBuilding(before.building?.id ?? null);
    show(from.cards); // after the picks: How busy notes what is picked as it opens (courses/pulse/live.ts)
    setFrom(from.outer);
  } : undefined, () => ((under.current = null), setFrom(null))];
}
