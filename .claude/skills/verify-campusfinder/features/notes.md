# Notes

One line someone leaves at a place for whoever comes next, for good. No replies.

## Sub-features

- `notes-card` shows the notes of a building, place or shared room, and leaves, takes back or reports one.
- `notes-list` lists each place's latest.
- `notes-map` puts a slip of paper over those places, with the words of the one nearest the middle.

## How to get to it (user POV)

- Open a building or place, then **Notes** on its card, or, where nobody has left one yet, `More options`, `Leave a note`.
- The empty search field, `More`, `Notes people left`.
- Tap a slip on the map: the card opens at its notes.

## Driving it with ui.sh

Preconditions: baseline. The local server starts with no notes and forgets them when it stops or `vite.config.ts` or a module it loads changes.

- **Card.** `$U open '?b=TFDL'`, `$U click button 'More options'`, `$U click menuitem 'Leave a note'` (once it has one, the card has a `Notes` section, its latest note after the name), `$U fill 'Leave a note' 'Napped here in 2014.'`, `$U click button 'Post'`, `$U see 'yours'`. Its `Note options`, then `$U click menuitem 'Take it back'`, removes it; another's has `Report`.
- **Held.** The same with the word `stupid` in it: `$U see 'Held back'`, and `/api/notes` does not have it. Locally a few words stand in for the model.
- **Building with rooms.** Leave one on `?place=ICT%20121`, then `$U open '?b=ICT'`: its Notes have it with "ICT 121". Past ten, `Show older notes` fetches more.
- **List.** With one left: `$U click button 'Close'`, `$U click searchbox "$SB"`, `$U click button 'More'`, `$U click menuitem 'Notes people left'`; the row opens the library's card at its notes.
- **None there.** `$U open '?place=MS%20462'`: an office has no Notes, and no `Leave a note` in its menu.

## Gotchas

- `$U open` clears saved settings, which notes are the user's own too.
- Slips come after the ready flag, once search has everything, and only close up, as with a building's card open: wait for one with `$U ab wait '.tag.note'`. The words (`.tag.said`) hide where they would cover another tag.
- A route or a past year hides the slips.
