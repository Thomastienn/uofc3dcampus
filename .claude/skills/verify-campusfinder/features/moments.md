# Moments

What happened to people at a place, left with one tap in fixed phrases and counted for everyone after.

## Sub-features

- `moments-card` shows what people left at a building, place or shared room, and adds or takes back the user's own.
- `moments-list` lists the latest all over campus.
- `moments-map` puts a bubble over those places.

## How to get to it (user POV)

- Open a building or place, then **Moments** on its card.
- The empty search field, `More`, `Moments`.
- Tap a bubble on the map.

## Driving it with ui.sh

Preconditions: baseline. The local server starts with no moments and forgets them when it stops.

- **Card.** `$U open '?b=TFDL'`, `$U click button 'Moments Did something happen to you here?'`, `$U click button 'Fell asleep here'`, `$U see 'You fell asleep here'`, `$U proof moments-card`. A bubble stands over TFDL. `$U click button 'Fell asleep here · 1'` takes it back.
- **List.** With one left: `$U click button 'Close'`, `$U click searchbox "$SB"`, `$U click button 'More'`, `$U click menuitem 'Moments'`, `$U see 'You fell asleep here'`; the row opens the library's card.
- **None there.** `$U open '?place=MS%20462'`: an office has no Moments.

## Gotchas

- `$U open` clears saved settings, the user's own moments too: they then count as someone else's.
- Bubbles come after the ready flag, once search has everything: wait for one with `$U ab wait '.tag.moment'`.
- A route or a past year hides the bubbles.
