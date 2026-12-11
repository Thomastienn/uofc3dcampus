// One library item's booking card (BookSection.tsx): a day, a free hour, 1 or 2 h, the visitor's name and email
// (asked at the first Book, then kept in this browser; Change books for someone else), the group's terms before its first booking there, then Book through the proxy.
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { Collapsible } from "@astryxdesign/core/Collapsible";
import { HStack } from "@astryxdesign/core/HStack";
import { Link } from "@astryxdesign/core/Link";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import { Selector } from "@astryxdesign/core/Selector";
import { StackItem } from "@astryxdesign/core/Stack";
import { Text } from "@astryxdesign/core/Text";
import { TextInput } from "@astryxdesign/core/TextInput";
import { ToggleButton, ToggleButtonGroup } from "@astryxdesign/core/ToggleButton";
import { VStack } from "@astryxdesign/core/VStack";
import { useState } from "react";
import { size } from "../ui/Header";
import { itemUrl, type Bookable, type Item } from "./bookable";
import { calgaryNow, dayLabel, hhmm, nextFree, slotState, week, type Slot } from "./slots";
import { addMine, emailOk, loadContact, loadMine, postBooking, saveContact, type BookOutcome, type Contact, type Mine } from "./visitor";

const NONE: Contact = { fname: "", lname: "", email: "" };

/** slots: the item's own, this week. mine: every booking made here, so its slots show taken before the grid knows. */
export function BookCard({ d, item, slots, mine, onBooked }: { d: Bookable; item: Item; slots: Slot[]; mine: Mine[]; onBooked: (m: Mine[]) => void }) {
  const g = d.groups[item.gid], now = calgaryNow(), today = now.slice(0, 10), days = week(now);
  const freeOn = (day: string) => slots.filter((s) => s.start.startsWith(day) && slotState(s, now, mine) === "free").length;
  const [day, setDay] = useState(() => days.find(freeOn) ?? today);
  const [start, setStart] = useState<string | null>(null);
  const [hours, setHours] = useState("1");
  const [contact, setContact] = useState(loadContact);
  const [draft, setDraft] = useState(contact ?? NONE);
  const [editing, setEditing] = useState(false);
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const [said, setSaid] = useState<(BookOutcome & { email: string }) | null>(null);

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

  const daySlots = slots.filter((s) => s.start.startsWith(day));
  const slot = daySlots.find((s) => s.start === start && slotState(s, now, mine) === "free");
  const next = slot && nextFree(slots, slot, now, mine);
  const end = hours === "2" && next ? next.end : slot?.end;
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
    if (busy || !slot || !end || Object.values(problem).some(Boolean)) return;
    const c = { fname: who.fname.trim(), lname: who.lname.trim(), email: who.email.trim() };
    saveContact(c);
    setContact(c);
    setEditing(false);
    setBusy(true);
    setSaid(null);
    const out = await postBooking({ lid: item.lid, gid: item.gid, eid: item.eid, start: slot.start, end, ...c });
    setBusy(false);
    if (out.ok) {
      addMine({ bookId: out.bookId, eid: item.eid, start: slot.start, end, made: calgaryNow() }, calgaryNow());
      onBooked(loadMine()); // the grid is cached for a minute: mark the hours taken here at once
      setStart(null);
    }
    setSaid({ ...out, email: c.email });
  }

  return (
    <VStack gap={3}>
      <HStack gap={2} vAlign="end" wrap="wrap">
        <StackItem size="fill">
          <Selector size={size} label="Day" value={day} onChange={(v) => v && (setDay(v), pick(null))}
            options={days.map((x) => ({ value: x, label: dayLabel(x, today), description: freeOn(x) ? `${freeOn(x)} free` : "Nothing free" }))} />
        </StackItem>
        <SegmentedControl size={size} label="Length" value={hours} onChange={setHours}>
          <SegmentedControlItem value="1" label="1 h" />
          <SegmentedControlItem value="2" label="2 h" isDisabled={!!slot && !next} />
        </SegmentedControl>
      </HStack>
      {!daySlots.length ? <Text color="secondary">The library offers no times for this room on that day.</Text> : (
        <VStack gap={1}>
          <ToggleButtonGroup size={size} label="Start time" value={slot?.start ?? null} onChange={(v) => pick(typeof v === "string" ? v : null)}>
            {daySlots.map((s) => {
              const st = slotState(s, now, mine);
              return (
                <ToggleButton key={s.start} value={s.start} label={st === "free" ? hhmm(s.start) : `${hhmm(s.start)}, ${st === "past" ? "begun" : "booked"}`} isDisabled={st !== "free"}>
                  <Text color="inherit" hasTabularNumbers hasStrikethrough={st === "booked"}>{hhmm(s.start)}</Text>
                </ToggleButton>
              );
            })}
          </ToggleButtonGroup>
          <Text type="supporting" color="secondary">Booked hours are struck through; hours that have begun are greyed out.{hours === "2" || !slot || next ? "" : " 2 h needs the next hour free."}</Text>
        </VStack>
      )}
      {edit ? (
        <VStack gap={2}>
          <HStack gap={2} vAlign="center">
            <StackItem size="fill">
              <Text color="secondary">{contact && !refused
                ? "Booking for someone else? Enter their name and email. They are kept for next time, until you change them back."
                : "Asked once: kept in this browser only, so your next booking is one tap. Change it any time."}</Text>
            </StackItem>
            {contact && !refused && (
              <StackItem>
                <Button size={size} variant="ghost" label="Cancel" onClick={() => (setEditing(false), setChecked(false))} />
              </StackItem>
            )}
          </HStack>
          <HStack gap={2}>
            <StackItem size="fill">
              <TextInput size={size} label="First name" autoComplete="given-name" value={draft.fname} onChange={(v) => setDraft({ ...draft, fname: v })} status={status("fname")} />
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
            <Text color="secondary">Booking as {contact.fname} {contact.lname} · {contact.email}</Text>
          </StackItem>
          <StackItem>
            <Button size={size} variant="ghost" label="Change" onClick={() => (setDraft(contact), setEditing(true))} />
          </StackItem>
        </HStack>
      )}
      {g.terms && first && (
        <VStack gap={1}>
          <Collapsible defaultIsOpen={false} trigger={<Text weight="semibold">{g.name}: library terms</Text>}>
            <Text as="p" color="secondary">{g.terms}</Text>
          </Collapsible>
          <Text type="supporting" color="secondary">Booking agrees to these terms.</Text>
        </VStack>
      )}
      <Button size={size} label={slot && end ? `Book ${hhmm(slot.start)}–${hhmm(end)}` : "Pick a start time"} isDisabled={!slot} isLoading={busy} onClick={book} />
      {said && (said.ok
        ? <Banner status="success" collapsible={false} title={`Booked, pending: click the confirm link sent to ${said.email} within 1 hour, or the library releases it.`} />
        : <Banner status="error" collapsible={false} title={said.error}
            description={said.library ? <Link href={itemUrl(item.eid)} isExternalLink>Book on the library's page</Link> : undefined} />)}
    </VStack>
  );
}
