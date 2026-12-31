# Explore 3D

Stand on campus at eye level, move around, teleport into a room, and return to the map. The full controls are in `docs/explore.md`.

## Sub-features

- `explore-enter` starts at the Olympic Arch.
- `explore-move` moves the person.
- `explore-teleport` goes to a room.
- `explore-leave` returns to the map as it was.

## How to get to it (user POV)

- `Explore 3D` on the map: click it, or drag it onto a spot.
- `3D view` on a room's card, `Go inside` on a building's.
- Open a shared link, `?explore&place=MS%20211`.

## Driving it with ui.sh

Preconditions: baseline.

- **Enter.** `$U open ''`, `$U click button 'Explore 3D'`, `$U see 'Teleport'`, `$U proof explore-enter`. The arch stands ahead over a path.
- **Move.** Click the ground ahead: `$U ab mouse move 640 600`, `$U ab mouse down`, `$U ab mouse up`, `$U proof explore-move`. The arch is nearer.
- **Teleport.** `$U click button 'Teleport'`, `$U fill 'Teleport to a destination' 'MS 211'`, `$U see 'MS 211Y'`, `$U click button 'MS 211 Floor 02 · Mathematical Sciences · Classroom · 50 seats'`, `$U see 'Room 211'`, `$U proof explore-teleport`. The controls name `MS`, `Room 211` and `Floor 02`, and the picture is inside a room.
- **Leave.** `$U click button 'Back to map'`, `$U see 'Washrooms'`.

## Gotchas

- `$U ab keydown w` does nothing: agent-browser sends no key code, and the app needs one. Click the ground to move; keyboard walking needs Claude in Chrome (`docs/agent-testing.md`).
- Result names put the floor first here (`MS 211 Floor 02 · …`), unlike the map's search.
- `verylow` draws no furniture. For indoor looks open with `'?quality=low'`.
- Dragging the person onto the map is not driven yet.
