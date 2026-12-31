// One library item's booking card (BookSection.tsx): a day, a free hour, one or two of the room's slots (1 or 2 h for most), the visitor's name and email
// (asked at the first Book, then kept in this browser; Change books for someone else), the group's own questions (never kept),
// its terms before its first booking there, then Book through the proxy.
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Selector } from "@astryxdesign/core/Selector";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextArea } from "@astryxdesign/core/TextArea";
import { TextInput } from "@astryxdesign/core/TextInput";
import { ToggleButton, ToggleButtonGroup } from "@astryxdesign/core/ToggleButton";
import { VStack } from "@astryxdesign/core/VStack";
import { useEffect, useRef, useState } from "react";
import { size, touch } from "../ui/Header";
import { itemUrl, type Bookable, type Item } from "./bookable";
import { tickText, unmet, type Answers, type Question } from "./questions";
import { calgaryNow, dayLabel, hhmm, lengthLabel, nextFree, slotState, week, type Slot } from "./slots";
import { addMine, emailOk, inboxFor, loadContact, loadMine, phoneOf, postBooking, saveContact, type BookOutcome, type Contact, type Mine } from "./visitor";

const NONE: Contact = { fname: "", lname: "", email: "" };

/** Opens the mail app; if the page is still in front after a moment, no app took the link: open webmail instead, in
 *  this tab (a timer may not open one). The banner goes with it; the booking stays under "Booked in this browser". */
let pendingApp: (() => void) | null = null;
function openApp(app: string, web: string) {
  pendingApp?.();
  const t = setTimeout(() => (stop(), !document.hidden && (location.href = web)), 1500);
  // not blur: Safari's "Open in Outlook?" prompt and its "address is invalid" alert may blur the page
  const stop = () => {
    clearTimeout(t);
    removeEventListener("pagehide", stop);
    document.removeEventListener("visibilitychange", stop);
    pendingApp = null;
  };
  addEventListener("pagehide", stop);
  document.addEventListener("visibilitychange", stop);
  pendingApp = stop;
  location.href = app;
}

/** One of the group's questions, by what it takes: a tick for each answer it lists or its only one, a choice of several, or typed words. */
function Ask({ q, answer, set, wrong }: { q: Question; answer: string[]; set: (a: string[]) => void; wrong: boolean }) {
  const { options, label } = q, need = q.required ? { isRequired: true } : { isOptional: true };
  const status = wrong ? { type: "error" as const, message: answer[0] ? "Keep it under 500 characters." : "The library needs this to book." } : undefined;
  if (q.kind === "checkbox" || options.length === 1) {
    const { text, page } = tickText(label);
    const ticks = options.map((o, i) => (
      <CheckboxInput key={o} {...need} label={options.length > 1 ? `${text}: ${o}` : text} description={options.length > 1 ? undefined : o} value={answer.includes(o)}
        onChange={(on) => set(on ? [...answer, o] : answer.filter((x) => x !== o))} status={i === options.length - 1 ? status : undefined} />
    ));
    return page ? <VStack gap={1}>{ticks}<Link href={page} isExternalLink>Open the page</Link></VStack> : ticks;
  }
  if (options.length)
    return <Selector size={size} {...need} label={label} placeholder="Choose" value={answer[0]} onChange={(v) => set([v])} options={options.map((o) => ({ value: o, label: o }))} status={status} />;
  const Typed = q.kind === "textarea" ? TextArea : TextInput;
  return <Typed size={size} {...need} label={label} value={answer[0] ?? ""} onChange={(v: string) => set(v ? [v] : [])} status={status} />;
}

/** slots: the item's own, this week. mine: every booking made here, so its slots show taken before the grid knows. from: the day to open on, where an hour is free then. */
export function BookCard({ d, item, slots, mine, onBooked, from }: { d: Bookable; item: Item; slots: Slot[]; mine: Mine[]; onBooked: (m: Mine[]) => void; from?: string }) {
  const g = d.groups[item.gid], now = calgaryNow(), today = now.slice(0, 10), days = week(now);
  const freeOn = (day: string) => slots.filter((s) => s.start.startsWith(day) && slotState(s, now, mine) === "free").length;
  const [day, setDay] = useState(() => (from && freeOn(from) ? from : days.find(freeOn) ?? today));
  const [start, setStart] = useState<string | null>(null);
  const [hours, setHours] = useState("1");
  const [contact, setContact] = useState(loadContact);
  const [draft, setDraft] = useState(contact ?? NONE);
  const [editing, setEditing] = useState(false);
  const [checked, setChecked] = useState(false);
  const [answers, setAnswers] = useState<Answers>({});
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<(BookOutcome & { email: string }) | null>(null);
  const answer = useRef<HTMLDivElement>(null);
  useEffect(() => { if (said?.ok) answer.current?.focus(); }, [said]); // the Book button that had the focus is gone

  const asks = g.questions ?? [];
  const domains = g.emailDomains.join(" or ");
  // a saved email this group refuses opens the fields, saying why
  const refused = !!contact && !emailOk(contact.email, g.emailDomains);
  // no saved contact: the fields wait for the first Book
  const edit = editing || refused;
  const who = edit || !contact ? draft : contact;
  const problem = {
    fname: !who.fname.trim() && "Enter your first name.",
    lname: !who.lname.trim() && "Enter your last name.",
    email: !who.email.trim() ? "Enter your email." : !emailOk(who.email, g.emailDomains) && `Use your ${domains} email: the library books this room for those only.`,
  };
  const status =(k: keyof typeof problem) => ((checked || (k === "email" && refused)) && problem[k] ? { type: "error" as const, message: problem[k] } : undefined);

  const daySlots = slots.filter((s) => s.start.startsWith(day) && slotState(s, now, mine) !== "past");
  const slot = daySlots.find((s) => s.start === start && slotState(s, now, mine) === "free");
  const next = slot && nextFree(slots, slot, now, mine);
  const end = hours === "2" && next ? next.end : slot?.end;
  const inbox = said?.ok ? inboxFor(said.email, phoneOf(navigator.userAgent, navigator.maxTouchPoints)) : null;
  const first = !mine.some((b) => d.items.find((i) => i.eid === b.eid)?.gid === item.gid);

  function pick(s: string | null) {
    setStart(s);
    setSaid(null);
    const picked = slots.find((x) => x.start === s);
    if (picked && !nextFree(slots, picked, now, mine)) setHours("1");
  }

  async function book() {
    if (!contact && !editing) return setEditing(true);
    setChecked(true);
    if (busy || !slot || !end || Object.values(problem).some(Boolean) || asks.some((q) => unmet(q, answers[q.name]))) return;
    const c = { fname: who.fname.trim(), lname: who.lname.trim(), email: who.email.trim() };
    saveContact(c);
    setContact(c);
    setEditing(false);
    setBusy(true);
    setSaid(null);
    const out = await postBooking({ lid: item.lid, gid: item.gid, eid: item.eid, start: slot.start, end, ...c, answers });
    setBusy(false);
    if (out.ok) {
      addMine({ bookId: out.bookId, eid: item.eid, start: slot.start, end, made: calgaryNow() }, calgaryNow());
      onBooked(loadMine()); // the grid is cached for a minute: mark the hours taken here at once
      setStart(null);
      setAnswers({}); // each booking makes its own promises
      setChecked(false);
    }
    setSaid({ ...out, email: c.email });
  }

  return (
    <VStack gap={4}>
      <Selector size={size} label="Day" value={day} onChange={(v) => v && (setDay(v), pick(null))}
        options={days.map((x) => ({ value: x, label: dayLabel(x, today), description: freeOn(x) ? `${freeOn(x)} free` : "Nothing free" }))} />
      {!daySlots.length ? <Text color="secondary">{day === today ? "No hours left today." : "The library offers no hours on this day."}</Text> : (
        <VStack gap={2}>
          <Text weight="semibold">Start time</Text>
          <ToggleButtonGroup size={size} label="Start time" value={slot?.start ?? null} onChange={(v) => pick(typeof v === "string" ? v : null)}>
            {daySlots.map((s) => {
              const booked = slotState(s, now, mine) === "booked";
              return (
                <ToggleButton key={s.start} value={s.start} elevation={booked ? "none" : "low"} label={booked ? `${hhmm(s.start)}, booked` : hhmm(s.start)} isDisabled={booked}>
                  <Text color="inherit" hasTabularNumbers hasStrikethrough={booked}>{hhmm(s.start)}</Text>
                </ToggleButton>
              );
            })}
          </ToggleButtonGroup>
          {slot && !next && <Text type="supporting" color="secondary">{lengthLabel(slot, 1)} only: the time after is not free.</Text>}
        </VStack>
      )}
      {slot && (
        <>
          <VStack gap={1} hAlign="start">
            <Text weight="semibold">Length</Text>
            <SegmentedControl size={size} label="Length" value={hours} onChange={setHours}>
              <SegmentedControlItem value="1" label={lengthLabel(slot, 1)} />
              <SegmentedControlItem value="2" label={lengthLabel(slot, 2)} isDisabled={!next} />
            </SegmentedControl>
          </VStack>
          {edit ? (
            <VStack gap={2}>
              <HStack gap={2} vAlign="center">
                <StackItem size="fill">
                  <Text color="secondary">{contact && !refused
                    ? "Kept for next time, until you change it back."
                    : "Asked once, then kept in this browser only."}</Text>
                </StackItem>
                {contact && !refused && (
                  <StackItem>
                    <Button size={size} variant="ghost" label="Cancel" onClick={() => (setEditing(false), setChecked(false))} />
                  </StackItem>
                )}
              </HStack>
              <HStack gap={2}>
                <StackItem size="fill">
                  <TextInput size={size} label="First name" hasAutoFocus={editing && !touch} autoComplete="given-name" value={draft.fname} onChange={(v) => setDraft({ ...draft, fname: v })} status={status("fname")} />
                </StackItem>
                <StackItem size="fill">
                  <TextInput size={size} label="Last name" autoComplete="family-name" value={draft.lname} onChange={(v) => setDraft({ ...draft, lname: v })} status={status("lname")} />
                </StackItem>
              </HStack>
              <TextInput size={size} type="email" inputMode="email" autoComplete="email" label="Email" value={draft.email} onChange={(v) => setDraft({ ...draft, email: v })}
                description={`${domains ? `A ${domains} address. ` : ""}The library emails it a link to confirm.`} status={status("email")} />
            </VStack>
          ) : contact && (
            <HStack gap={2} vAlign="center">
              <StackItem size="fill">
                <VStack>
                  <Text>{contact.fname} {contact.lname}</Text>
                  <Text color="secondary">{contact.email}</Text>
                </VStack>
              </StackItem>
              <StackItem>
                <Button size={size} variant="ghost" label="Change" onClick={() => (setDraft(contact), setEditing(true))} />
              </StackItem>
            </HStack>
          )}
          {asks.map((q) => (
            <Ask key={q.name} q={q} answer={answers[q.name] ?? []} set={(a) => setAnswers({ ...answers, [q.name]: a })} wrong={checked && unmet(q, answers[q.name])} />
          ))}
          {g.terms && (first || asks.length > 0) && (
            <Collapsible defaultIsOpen={false} trigger={<Text color="secondary">Booking agrees to the library's terms</Text>}>
              <Text as="p" color="secondary">{g.terms}</Text>
            </Collapsible>
          )}
          <Button size={size} label={`Book ${hhmm(slot.start)}–${hhmm(end!)}`} isLoading={busy} onClick={book} />
        </>
      )}
      {start && !slot && !said && <Banner role="alert" status="warning" collapsible={false} title={`${hhmm(start)} is no longer free`} description="Pick another time." />}
      {said && <div ref={answer} tabIndex={-1}>{said.ok
        ? <Banner status="success" collapsible={false} title="Confirm within 1 hour"
            description={`Click the link the library sent to ${said.email}, or it releases the booking.`}
            endContent={inbox && <Button size={size} variant="secondary" label={`Open ${inbox.name}`} href={inbox.href} target={inbox.href.startsWith("intent:") ? undefined : "_blank"} rel="noopener noreferrer"
              onClick={inbox.app ? (e) => (e.preventDefault(), openApp(inbox.app!, inbox.href)) : undefined} />} />
        : <Banner status="error" collapsible={false} title={said.error}
            description={said.library ? <Link href={itemUrl(item.eid)} isExternalLink>Book on the library's page</Link> : undefined} />}</div>}
    </VStack>
  );
}
