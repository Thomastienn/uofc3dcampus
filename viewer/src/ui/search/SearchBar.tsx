// The search over the map: the field in its card, a strip of topics under it on the plain map, and, in a second card that drops over
// that strip and whatever is under it, the topics while the field is empty and focused (Shortcuts.tsx), or the results as you type (Found.tsx).
import { Card } from "@astryxdesign/core/Card";
import { HStack } from "@astryxdesign/core/HStack";
import { IconButton } from "@astryxdesign/core/IconButton";
import { StackItem } from "@astryxdesign/core/Stack";
import { TextInput } from "@astryxdesign/core/TextInput";
import { VStack } from "@astryxdesign/core/VStack";
import { Settings } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, useSyncExternalStore } from "react";
import { MAIN } from "../../campus/sites";
import { play } from "../../campus/years/play";
import { boot } from "../../first/boot";
import { CampusMenu } from "../CampusMenu";
import { size, touch } from "../Header";
import { Apart } from "../later/Apart";
import { useWarm } from "../later/later";
import { Found, Shortcuts } from "../later/parts";
import { actions, isSpot, ui, type Hit, type UIState } from "../store";
import type { CardLink } from "../../camera/cardLink";
import type { Opens } from "./Found";
import { forget, note, notePlace, type CardSeen, type Pinned, type RouteDone } from "./recent/recent";
import { norm } from "./results";
import { Strip } from "./Strip";
import { searchUsed } from "./used";
import type { Topic } from "./topics";

/** The link's missed text (UIState.linkMiss) last put in the search field: once per link, however often SearchBar mounts. */
let missShown = "";

export function SearchBar({ s, onTyped, onUse, clear, compact, onSettings, onNumbers, onPulse, onNearest, onMeet, onEvents, onNotes, onCard, onRoute, rowRef, ...opens }: Opens & { s: UIState; onTyped: (typed: boolean) => void; onUse: () => void; clear: React.RefObject<() => void>; compact: boolean; onSettings: () => void; onNumbers: () => void; onPulse: () => void; onNearest: () => void; onMeet: () => void; onEvents: () => void; onNotes: () => void; onCard: (l: CardLink) => void; onRoute: (l: RouteDone["route"]) => string | null; rowRef: React.Ref<HTMLDivElement> }) {
  const row = useRef<HTMLDivElement>(null);
  const results = useRef<HTMLDivElement>(null);
  const pending = useRef(""), listed = useRef("");
  const [q, setQ] = useState(boot.typed); // before this field was here, in the page's own
  useLayoutEffect(() => { if (boot.handOver(row.current!.parentElement!)) pending.current = q; }, []);
  // the field or a shortcut has the focus
  const [focus, setFocus] = useState(false), asks = (e: EventTarget | null) => e instanceof Element && !!e.closest("input, .ui-chips");
  useEffect(() => { clear.current = () => setQ(""); return () => onTyped(false); }, []); // Explore 3D takes this bar away, text and all
  useEffect(() => onTyped(!!norm(q)), [q]);
  const used = focus || !!norm(q); // the topics or the results show
  useEffect(() => { if (used) searchUsed(), onUse(); }, [used]);
  useEffect(() => { if (s.linkMiss !== missShown) setQ(missShown = s.linkMiss); }, [s.linkMiss]);
  useEffect(() => {
    function dismiss(e: PointerEvent) {
      if (!(e.target as Element).closest(".ui-search")) setQ("");
    }
    function shortcut(e: KeyboardEvent) {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey || document.querySelector("dialog[open]")) return;
      if ((e.target as HTMLElement).closest?.("input, textarea, select")) return;
      e.preventDefault();
      row.current?.querySelector("input")?.focus();
    }
    addEventListener("pointerdown", dismiss);
    addEventListener("keydown", shortcut);
    return () => { removeEventListener("pointerdown", dismiss); removeEventListener("keydown", shortcut); };
  }, []);
  const n = norm(q);
  const done = () => {
    pending.current = "";
    setQ("");
    (document.activeElement as HTMLElement | null)?.blur();
  };
  function keys(e: React.KeyboardEvent) {
    if ((e.target as Element).closest("[role=menu]")) return; // More's own keys: Escape closes only the menu
    if (e.key === "Escape") { e.stopPropagation(); done(); return; }
    const buttons = [...results.current?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)") ?? []];
    if (e.key === "Enter" && n && e.target instanceof HTMLInputElement && !e.nativeEvent.isComposing) {
      e.preventDefault();
      if (q === listed.current) buttons[0]?.click();
      else pending.current = q; // Found.tsx opens it once it is listed
    }
    if (!buttons.length || (e.key !== "ArrowDown" && e.key !== "ArrowUp")) return;
    e.preventDefault();
    const next = buttons.indexOf(e.target as HTMLButtonElement) + (e.key === "ArrowDown" ? 1 : -1);
    (buttons[next] ?? row.current?.querySelector("input"))?.focus();
  }
  const pick = (x: Hit) => (notePlace(x), isSpot(x) ? actions.pickRoom(x) : actions.selectBuilding(x.id), done());
  /** A search put in the field. A finger's keyboard would cover its results. */
  function ask(to: string) {
    setQ(to);
    if (touch) (document.activeElement as HTMLElement | null)?.blur();
    else row.current?.querySelector("input")?.focus();
  }
  function open(t: Topic) {
    if ("open" in t) return done(), t.open === "dates" ? opens.onDates(null) : t.open === "notices" ? opens.onNotices() : t.open === "clubs" ? opens.onClubs("") : t.open === "programs" ? opens.onPrograms(null) : t.open === "awards" ? opens.onAwards("") : t.open === "work" ? opens.onWork() : t.open === "mine" ? opens.onMine() : t.open === "courses" ? opens.onCourses() : t.open === "book" ? opens.onBook() : t.open === "staff" ? opens.onStaff("") : t.open === "events" ? onEvents() : t.open === "notes" ? onNotes() : onNearest();
    // a route's panel stays over the list of pins: its places as results then
    if (s.route) return ask(t.pins);
    actions.dropPlace(); // its card would cover the list too
    actions.showAll(t.pins);
    if (ui.get().shown?.spots.length) return done();
    actions.clearShown(); // still loading: results come in as it does,
    if (!s.allFound) early.current = t; // and the pins once it has
    ask(t.pins);
  }
  /** A Recent row that is no place, done again. onRoute gives the place it no longer finds: the field says so. */
  function again(r: RouteDone | Pinned | CardSeen) {
    if ("route" in r) {
      const gone = onRoute(r.route);
      return gone === null ? (note(r), done()) : (forget(r), ask(gone));
    }
    note(r);
    if ("card" in r) return done(), onCard(r.card);
    if (s.route) return ask(r.find);
    actions.dropPlace();
    actions.showAll(r.find, r.guess);
    if (ui.get().shown?.spots.length) return done();
    actions.clearShown();
    ask(r.find);
  }
  const openNow = useRef(open), onTopic = useCallback((t: Topic) => openNow.current(t), []); // one function for good, so Strip is not drawn again
  openNow.current = open;
  /** The topic asked for while the campus loads, for as long as the field holds its search. */
  const early = useRef<Topic>(undefined);
  useEffect(() => {
    const t = early.current;
    if (s.allFound && t && "pins" in t && q === t.pins) open(t);
  }, [s.allFound]);
  // the plain map: no card on it, in the sheet or beside it (App measures both), and no past year or card of the years just played
  const played = useSyncExternalStore(play.subscribe, () => play.get().status === "done");
  const plain = !s.insets.bottom && !s.insets.left && !s.route && s.year === null && !played, chips = focus && !n;
  return (
    // rowRef: what covers the map's top. The strip keeps its room under the dropped card, so the map does not move
    <VStack ref={rowRef} gap={1} className="ui-top">
      <VStack ref={row} onKeyDown={keys} onFocus={(e) => setFocus(asks(e.target))} onBlur={(e) => setFocus(asks(e.relatedTarget))} className="ui-search">
        <Card elevation="med" padding={2} className="ui-field">
          <VStack gap={2}>
            <HStack gap={1} vAlign="center">
              {/* drawn after the field but before it for a keyboard, whose next stop from the field is then the topics or results under it */}
              <IconButton size={size} label="Settings" tooltip="Settings" icon={<Settings size={19} />} variant="ghost" onClick={onSettings} style={{ order: 1 }} />
              <StackItem size="fill">
                <TextInput size="lg" label="Search rooms, buildings, places, courses, degrees, events and staff" isLabelHidden type="search" startIcon="search" hasClear
                  placeholder="Search rooms, courses, staff…" value={q} onChange={setQ} enterKeyHint="search" />
              </StackItem>
            </HStack>
            {/* under the field, which so stays where the loading screen had it */}
            {!compact && s.campus && s.campus !== MAIN && <HStack><CampusMenu current={s.campus} /></HStack>}
          </VStack>
        </Card>
        <Apart when={chips}>
          {chips && <Card elevation="med" padding={2} className="ui-drop">
            <Shortcuts onRoute={!!s.route} onTopic={open} ready={s.allFound} onPlace={pick} onAgain={again} onPulse={() => (done(), onPulse())} onNumbers={() => (done(), onNumbers())} onMeet={() => (done(), onMeet())} onMine={() => (done(), opens.onMine())} />
          </Card>}
        </Apart>
        {/* before the first letter too, once all else is in: it reads its lists then */}
        <Apart when={useWarm() || focus || !!n}><Found s={s} q={q} setQ={setQ} done={done} onPick={pick} rows={results} listed={listed} pending={pending} onEvents={onEvents} {...opens} /></Apart>
      </VStack>
      {plain && <Strip onTopic={onTopic} isHidden={!!n || focus} />}
    </VStack>
  );
}
