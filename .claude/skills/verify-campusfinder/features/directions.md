# Directions

From a place's card, pick a start and get a walking route: time, distance, floors by stairs, the buildings passed, and a preview that plays the walk.

## Sub-features

- `route-pick` makes a route from a searched start.
- `route-preview` plays the walk in Map, Follow and Walk views, to `Arrived`.
- `route-options` changes the preference, pace or round trip.
- `route-close` returns to the plain map.
- `route-link` opens the same route from a shared link.
- `route-back` closes one open thing at a time with the browser's Back, and leaves the app only from the plain map.

## How to get to it (user POV)

- `Directions` on a room, place or building card, then a start from search or `Use my location`.
- Open a shared link, `?from=MS%20211&to=ST%20140`.
- The browser's Back button, or a phone's Back gesture, with anything open.

## Driving it with ui.sh

Preconditions: baseline.

- **Open.** `$U open ''`, `$U fill "$SB" 'MS 211'`, `$U see 'MS 211Y'`, `$U click button 'MS 211 Mathematical Sciences · Floor 02'`, `$U see 'Building open'`, `$U click button 'Directions'`, `$U see 'Use my location'`.
- **Pick the start.** `$U fill 'Starting point' 'ST 140'`, `$U see 'Science Theatres'`, `$U click button 'ST 140 Science Theatres · Floor 01'`, `$U see 'Preview route'`. The heading is `MS 211` with `From ST 140`, `2 min`, `109 m`, `1 floor by stairs` and `ST › MS`. The map draws the line.
- **Proof.** `$U proof directions-route`.
- **Preview.** `$U click button 'Preview route'`, `$U click radio 'Walk'`, `$U see 'min left'`, `$U proof directions-walk`, then `$U see 'Arrived'` (about 20 s from the start). The slider `Distance along the route` grows; the button turns from `Pause` to `Replay`.
- **Options.** `$U open '?from=MS%20211&to=ST%20140'`, `$U click button 'Route options Best · Normal pace'`, `$U click radio 'Slow'`, `$U see 'Slow pace'`.
- **Close.** `$U click button 'Close'`, `$U see 'Washrooms'`.
- **Back.** On the phone page (`PHONE=1 $U open ''`) follow **Open** to `Use my location`, then `$U ab back` three times with `$U proof directions-back-<n>` after each: the room card, then the `Mathematical Sciences` card, then the plain map. `$U ab eval "location.href + document.documentElement.dataset.ready"` still ends in `1`. One more `$U ab back` leaves for the page before (`about:blank` in a new session).
- **Back after a close.** Open the room card again, `$U click button 'Close'` (the building card shows), `$U ab back`: the plain map, and the next `$U ab back` leaves. No press does nothing and nothing opens again. The same holds for `Settings`, typed search text, `Add stop` and `Explore 3D`, and from both shared links.

## Gotchas

- ST 140 exists on floors 01 and B1. The floor is in the button name.
- Cold, hot or wet weather makes routes stay inside, and a clock at night closes buildings: both change the route. `open` pins them; say so when you change one.
- Floors, time and metres come from the data. After a graph rebuild compare with the old build, not with the numbers here.
- `$U ab back` goes back in history as a page script would. Chrome's own Back button can also pass over what a page opened before its first tap, such as a shared link's card: not driven here.
- The view switches are `radio`, not `button`.
- `Use my location` needs a position: `$U ab set geo 51.0790 -114.1300` before `open`. Not driven yet.
