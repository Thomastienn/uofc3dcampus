// A class's Discord server: an invite a student adds to a course's card for a term. What counts as an invite, and as a server for that course.
// No DOM, no app data: the Worker (keep.ts) loads it.

/** n: its number, as the owner's `npm run discords` lists it. code: its invite. day: the campus day it was added. */
export interface Server { n: number; code: string; name: string; members: number; day: string }
/** What the Worker says of one just added. held: only the owner sees it, until `npm run discords keep`. */
export interface Added { server: Server; held: boolean }

export const joinUrl = (code: string) => `https://discord.gg/${code}`;

/** The invite in a pasted link, null when it is none: only Discord's own addresses, so nothing else ever gets a link here. */
export const inviteOf = (link: string) => /^\s*(?:https?:\/\/)?(?:www\.)?(?:discord\.gg|discord(?:app)?\.com\/invite)\/([\w-]{2,40})\/?(?:\?\S*)?\s*$/i.exec(link)?.[1] ?? null;

/** Whether a server's name or description says it is for a course: its number, and how its subject starts, as students write "bio 211" for BIOL 211. */
export function isFor(says: string, course: string): boolean {
  const [subject, number] = course.split(" ");
  return new RegExp(`(?<![A-Z])${subject.slice(0, 3)}`, "i").test(says) && new RegExp(`(?<!\\d)${number.slice(0, 3)}(?!\\d)`).test(says);
}
