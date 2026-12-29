# Little-known spots

Question (2026-12-29): what useful things are on campus that most people do not know of, such as the microwave in Engineering, and
who says so?

The answers are in `scripts/places_tips.py`: 50 places with a tip, 26 of which were not on the map before. Each tip names its
source. In the app: the Little-known shortcut, search ("microwave", "nap pod", "free fruit"), and the place's card.

## How it was looked for

- Official pages: the university's faculties, libraries, Active Living, the Students' Union, UCalgary News and its student blog.
- Reddit (r/UCalgary), 2022 to 2026, through a search tool. Each quote kept was looked up in its thread a second time. What the
  thread only partly said was dropped, or worded as it was said.

Eight official pages were also opened by hand: nap pod booking, the fruit list, the Women's Resource Centre, two makerspaces,
Nickle Galleries, video games, and the archives. The rest rest on the first reading.

## What a student's word is worth

A comment on Reddit is one person's word on one day. It is used only where no official page says it, with the month it was
written, and the card says "We have not checked it". In search it counts for less than any other source. The weekly check
(`scripts/fetch_page_facts.py`) looks at the official pages again; it cannot read Reddit, so these tips grow old unseen.
A place that only a student names is left out of the plain pages (`viewer/src/pages/`), which have no way to mark it.

## To settle by walking past

| What | Not known |
|---|---|
| Microwave in the Engineering lounge | which room on the second floor; one thread, February 2025 |
| Microwaves in MacEwan Student Centre | floor and spot; the page names only the building |
| Microwave in the Scurfield lounge (SH 462) | whether it is for business students only; heard in October 2023 |
| Chargers at Gallagher Library | whether they are still lent; heard in January 2023 |

## Left out

| What | Why |
|---|---|
| Microwave in Social Sciences near Cinnzeo | another student could not find it |
| Microwave in the Education basement | one old comment |
| Engineering homerooms (ENF 305, ENA 106, END 04) | a card opens them for their own students only |
| Lounges of Law, Nursing, Social Work and Architecture | for their own students |
| Sealed tunnels, the Science A greenhouse | closed to the public |
| "Door to Nowhere", the butterfly case, theatre courtyards, couches on the 3rd floor of Mac Hall | no source says which building, or where in it |
| Showers in Engineering's civil wing, call booths in Hunter Student Commons | too vague to walk to |
| Bike cage and repair pumps | position in doubt |
| Fruit at the Faith and Spirituality Centre, the ceremonial fire site | religious rooms are not listed (`CLAUDE.md`) |
| Students' Union lockers, parking deals | not little known, or in the app already |
