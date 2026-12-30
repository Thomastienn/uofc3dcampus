// What each card is saved as in Recent (recent.ts): what search notes when one is picked, and the card itself when it is opened any other way.
import { useEffect } from "react";
import type { Award } from "../../../awards/list";
import { cardQuery } from "../../../camera/cardLink";
import type { CourseRef } from "../../../courses/courses";
import type { OpenDegree } from "../../../courses/degrees/DegreeHits";
import { titleOf } from "../../../courses/degrees/degrees";
import type { Listed } from "../../../events/events";
import { goneAt } from "../../../events/read";
import { personId, type Person } from "../../../staff/staff";
import { note, noteLooked, type CardSeen } from "./recent";

export const courseCard = ({ subject, number, title }: CourseRef): CardSeen => ({ card: { card: "course", id: `${subject} ${number}` }, name: `${subject} ${number}`, sub: title });
export function degreeCard({ program: p, plan }: OpenDegree): CardSeen {
  const { field, credential } = titleOf(p.name);
  return { card: { card: "degree", id: p.code, plan: plan ? p.plans[plan]?.name : undefined }, name: field, sub: credential };
}
export const eventCard = (e: Listed): CardSeen => ({ card: { card: "event", id: e.title, at: e.start, by: e.host }, name: e.title, sub: e.host, ends: goneAt(e) });
export const personCard = (p: Person): CardSeen => ({ card: { card: "person", id: personId(p) }, name: p.name, sub: [p.jobs[0].title, p.jobs[0].unit].filter(Boolean).join(", ") });
export const awardCard = (a: Award): CardSeen => ({ card: { card: "award", id: a.id }, name: a.name, sub: a.value });

/** A list opened at the words typed; one opened with none is a tap away in More. */
export const noteList = (id: "clubs" | "staff" | "awards", sub: string, q: string) => { if (q.trim()) note({ card: { card: "list", id, q: q.trim() }, name: q.trim(), sub }); };

/** The card on screen counts as looked at. */
export const useLooked = (c: CardSeen) => useEffect(() => noteLooked(c), [cardQuery(c.card)]);
