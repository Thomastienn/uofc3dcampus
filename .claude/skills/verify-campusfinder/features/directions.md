# Directions

From a place's card, pick a start and get a walking route. Its card is one of two: the plan (time, distance, how much is outside, floors by stairs), or, once `Show me the way` is pressed, the walk (the next step, played as a preview or followed by GPS).

## Sub-features

- `route-pick` makes a route from a searched start: a room, place or building.
- `route-starts` lists a few starts before anything is typed.
- `route-steps` says the way in words.
- `route-preview` plays the walk in Map, Follow and Walk views, to `Arrived`.
- `route-gps` follows the walker by GPS and counts what is left.
- `route-options` changes the preference, its sliders, the buildings to go round, pace or round trip.
- `route-close` returns to what the route was asked for from: the card, list or pins, with its floor, camera and scroll; the plain map when there was nothing.
- `route-link` opens the same route from a shared link.
- `route-voice` reads the steps aloud, only once its speaker is pressed.
- `route-stop` adds a stop, by search or by a kind on the way.
- `route-doors` names what may stop a walker: a door that needs a card, a locked gate, a door not known to be public.
- `route-avoid` goes round a way that is blocked ahead, from where the walker is.
- `route-back` closes one open thing at a time with the browser's Back, and leaves the app only from the plain map.

## How to get to it (user POV)

- `Directions` on a room, place or building card, then a start from search or `Use my location`.
- Open a shared link, `?from=MS%20211&to=ST%20140`.
- The browser's Back button, or a phone's Back gesture, with anything open.

## Driving it with ui.sh

Preconditions: baseline.

- **Open.** `$U open ''`, `$U fill "$SB" 'MS 211'`, `$U see 'MS 211Y'`, `$U click button 'MS 211 Classroom, 50 seats · Floor 02'`, `$U see 'Building open'`, `$U click button 'Directions'`, `$U see 'Use my location'`.
- **Pick the start.** `$U fill 'Starting point' 'ST 140'`, `$U see 'Upper level'`, `$U click button 'ST 140 Upper level, Lecture theatre · Floor 01'`, `$U see 'Show me the way'`. The heading is `MS 211` with a `From ST 140` button (it changes the start), `2 min`, `97 m` and `Inside all the way, 1 floor up by stairs`; the steps name the buildings. The map draws the line.
- **Proof.** `$U proof directions-route`.
- **Building start, steps.** `$U open '?place=EDC%20255'`, `$U click button 'Directions'`: `University station` and nearby buildings are listed. `$U fill 'Starting point' 'mac hall'`, click the `MacEwan Hall` row: the first step shows, `Leave MH on the east side`. Click it (name from `$U tree`) for the rest, down to `Arrive at EDC 255`.
- **Preview.** `$U click button 'Show me the way'`, `$U click radio 'Walk'`, `$U see 'min left'`, `$U proof directions-walk`, `$U click button 'Speed 1×'`, `$U click button 'Speed 2×'` (4×, as at 1× this walk takes over a minute and `see` waits 25 s), then `$U see 'Arrived'`. The slider `Distance along the route` grows; the button turns from `Pause` to `Replay`.
- **Spoken steps.** Replace `window.speechSynthesis` and `SpeechSynthesisUtterance` with a recorder through `$U ab eval` (its one voice needs `lang: 'en-CA'` and `localService: true`; headless Chrome has none). Play the preview to `Arrived`: nothing is recorded. `$U click button 'Read steps aloud'`, `Replay`, to `Arrived` again: the steps in order. After a reload, nothing again.
- **Stop on the way.** `PHONE=1 $U open '?from=MS%20211&to=EDC%20255'` says `6 min`. `$U click button 'Add stop'`, `$U see 'On the way'`: three cafés with the minutes each adds. Click `Brew & Blendz …` (name from `$U tree`), `+3 min`: the route says `9 min` and `2 stops`, `EDC 255` still last.
- **Doors.** `$U open '?from=MS%20211&to=PF%202101'` says `Card or key needed: room door in PF`, with a yellow `Card needed` tag at the door on the map, and still says so after `Show me the way`. `to=CSSH` says `May need a card: outside door of CSSH`, `from=AB&to=Playground` `gate outside`, tag `Locked gate`. No other tag covers these; on `PHONE=1` too.
- **Avoid the way ahead.** `$U open '?from=BI%20515&to=ENG%20114V&weather=-10&date=01-13'`, `$U click button 'Show me the way'`, `Pause` once the walker is in MS, `$U click button 'More'`, `$U click menuitem 'Avoid the way ahead'`: the new route starts where the walker stands, turns back when that is the shorter way round, and its line keeps off the stretch avoided.
- **Options.** `$U open '?from=MS%20211&to=ST%20140'`, `$U click button 'Route options'` (its hint names only what is not as usual, so none here), `$U click radio 'Slow'`, `$U see 'Slow pace'`. Three sliders and the folds `Doors and rooms` and `Roads and paths` show; `$U click combobox 'Route preference'` and another choice (an `option`, name from `$U tree`) moves them. A slider moved by the arrow keys makes it `Custom`, and the line at the foot says how the route differs from Best. `PHONE=1 $U open '?from=MS%20211&to=ICT%20121'` has the step `Go through ES to ICT`; `Route options`, `$U click button 'Go round ES, Earth Sciences'`, `$U see 'Round ES'` (the hint now): longer, no step names ES, and the sheet stays as far down as it was.
- **Close.** `$U click button 'Close'`: the `MS 211` card is back, on its floor. Two more `Close` and `$U see 'Washrooms'`. From `Study`, a building of its list, a spot in it, a route from there: `Close` leads to the spot, `Close` again to the list, that building still open, as far down as it was left, with its pins.
- **Back.** On the phone page (`PHONE=1 $U open ''`) follow **Open** to `Use my location`, then `$U ab back` three times (three from a route too) with `$U proof directions-back-<n>` after each: the room card, then the `Mathematical Sciences` card, then the plain map. `$U ab eval "location.href + document.documentElement.dataset.ready"` still ends in `1`. One more `$U ab back` leaves for the page before (`about:blank` in a new session).
- **Back from the preview.** `PHONE=1 $U open '?from=MS%20211&to=ST%20140'`, `$U click button 'Show me the way'`, `$U click radio 'Walk'`, `$U see 'min left'`, `$U ab back`, `$U see 'Show me the way'`: the plan, on the map, not playing, with every other way's time chip again and the way that was picked still picked. `$U ab eval history.state.layers` went from 2 to 1. The next `$U ab back` closes the route (0, as this link opened it over nothing), and the app is still there. The walk's X (`$U click button 'Back to the route'`) goes from 2 to 1 as well.
- **Back after a close.** Open the room card again, `$U click button 'Close'` (the building card shows), `$U ab back`: the plain map, and the next `$U ab back` leaves. No press does nothing and nothing opens again. The same holds for `Settings`, typed search text, `Add stop` and `Explore 3D`, and from both shared links.

## Gotchas

- ST 140 exists on floors 01 and B1. The floor is in the button name.
- Cold, hot or wet weather makes routes stay inside, and a clock at night closes buildings: both change the route. `open` pins them; say so when you change one.
- Floors, time and metres come from the data. After a graph rebuild compare with the old build, not with the numbers here.
- `$U ab back` goes back in history as a page script would. Chrome's own Back button can also pass over what a page opened before its first tap, such as a shared link's card: not driven here.
- The view switches are `radio`, not `button`.
- `Use my location` needs the permission, which headless Chrome denies, and a position. See below.

## Use my location

One tap starts the route once a fix arrives. Grant the permission first. The grant lasts while its socket is open, so leave this running and stop it with `kill $G`:

```bash
$U open ''
node -e 'const [ws, origin] = process.argv.slice(1), w = new WebSocket(ws);
w.onopen = () => w.send(JSON.stringify({ id: 1, method: "Browser.setPermission", params: { origin, permission: { name: "geolocation" }, setting: "granted" } }));' \
  "$($U ab get cdp-url | tail -1)" "$($U ab get url | tail -1 | grep -o '^http://[^/]*')" & G=$!
```

- **One tap.** Directions open as above, `$U click button 'Use my location'`, `$U see 'Finding location'`, then `$U ab set geo 51.0790 -114.1300`, `$U see 'Show me the way'`. The card says `From your location`. Do it to a building too: its way in is looked up first.
- **Fix already on.** `$U click button 'Show my location'` and `set geo` before opening Directions: the route starts at once. `$U click button 'From your location. Change start'` lists `Your location` and `Nearby rooms`; a pick changes the start, Back returns to the route. With a fix over 2 minutes old or less sure than 100 m, Directions opens that list and starts nothing.
- **Walked.** `$U open '?from=MS%20160&to=Crowsnest%20Hall'`, `$U click button 'Show my location'`, `$U ab set geo 51.079706 -114.131402` (300 m along; read a new spot off the line on the map if a graph rebuild moved it): the plan stays, however many fixes come. `$U click button 'Show me the way'`: `m left` and `Avoid the way ahead` show, not the player. At `51.079033 -114.133056` (450 m) both the minutes and the metres are fewer. `More`, `Add stop`, then `Back` returns to the walk. `Back to the route` shows the plan again. With `&loop` in the URL, `Avoid the way ahead` keeps the walk too.
- **Failed.** Without the grant, or off campus (`set geo 51.2 -114.13`): `Location unavailable`, and the button is back. A fix and then a block (the same call with `denied`) must end there too, after a tap on the button, not on a route from the old spot.
- **Called off.** `Back`, or typing in `Starting point`, before `set geo`: no route starts.

Until `set geo` the watch stays silent, which is how to see `Finding location…`. The position then outlives a reload: `kill $G; $U ab close`, then `open` and grant again before the next case. Chrome reports "not available" about 0.1 s before the first fix; the route must start all the same.
