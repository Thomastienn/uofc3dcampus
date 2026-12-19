# Search

One field finds rooms, buildings, places, courses and events. Picking a result opens its card and moves the map to it.

## Sub-features

- `search-room` lists rooms matching a code and opens the room's card.
- `search-none` says plainly that nothing matches.
- `search-miss` keeps the building and floor when a tap on the map misses every tag: only the room's card closes.
- `search-clear` empties the field and brings the quick buttons back.
- `search-link` opens the same card from a shared link, or says the place was not found.

## How to get to it (user POV)

- Type in the search field at the top.
- Open a shared link, `?place=MS%20211`.

## Driving it with ui.sh

Preconditions: baseline.

- **Match.** `$U open ''`, `$U fill "$SB" 'MS 211'`, `$U see 'MS 211Y'`. Two rows: `MS 211` and `MS 211Y`, both `Mathematical Sciences · Floor 02`.
- **Open.** `$U click button 'MS 211 Mathematical Sciences · Floor 02'`, `$U see 'Building open'`. The card's heading is `MS 211`, with `Directions`, `Explore here` and `I'm here`. The map shows floor 02 with 211 marked.
- **Proof.** `$U proof search-room`.
- **Missed tap.** With that card open, wait until the map stands still, then `$U ab mouse move 60 230` (phone page, `PHONE=1`; `900 300` on the desktop page), `$U ab mouse down`, `$U ab mouse up` (inside a room, off every tag), `$U see 'Visit inside'`. The room card closes as its `Close` does: the `Mathematical Sciences` card shows and the map keeps floor 02.
- **No match.** `$U open ''`, `$U fill "$SB" 'zzqqx'`, `$U see 'Nothing matches “zzqqx”'`.
- **Clear.** `$U click button "Clear $SB"`, `$U see 'Washrooms'`.
- **Link.** `$U open '?place=MS%20211'`, `$U see 'Building open'`.
- **Broken link.** `$U open '?place=zzqqx'`, `$U see 'was not found'`. The field holds `zzqqx`.

## Gotchas

- A result's button name is its title and subtitle together, and buildings add a distance that depends on the map's position. Read it from `$U tree`.
- Courses, events and bookable rooms load on their own and can add rows later. Wait for the row you need.
