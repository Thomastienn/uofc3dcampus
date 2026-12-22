# Map modes

Colours every building, the car parks or the ground by one thing, with a legend that says what the colours mean.

## Sub-features

- `mode-set` colours the map and shows the legend.
- `mode-off` returns to the plain map.
- `past-years` shows campus as it stood in a year, with a slider on its card.
- `busy-spots` puts the street counts on the map.

## How to get to it (user POV)

- `Map mode` (the layers button, bottom right), then a tile: Open now, Study spots, Food, Seats, Parking, Faculty, Year built, Height or Elevation.

## Driving it with ui.sh

Preconditions: baseline.

- **Set.** `$U open ''`, `$U proof map-modes-before`, `$U click button 'Map mode'`, `$U click button 'Open now'`, `$U see 'Which buildings are open'`, `$U proof map-modes-open`. The legend lists `Open`, `Closed` and `Hours not known`; on the picture most buildings are green and a few grey.
- **Off.** `$U click button 'Map mode: Open now'`, `$U click button 'Normal'`, `$U gone 'Which buildings are open'`.
- **Past years.** `$U click button 'Map mode'`, `$U click button 'Past years'`, `$U see 'Campus in 1960'`: most buildings are gone. `$U click button 'Back to today'` brings them back.
- **Busy spots.** `$U click button 'Map mode'`, `$U click button 'Busy spots'`: dark tags with counts stand along the roads. The same two clicks take them off.

## Gotchas

- The open button's name changes with the mode (`Map mode: Open now`).
- `Open now` reads the pinned clock. To see closed buildings open with `'?time=03:00'`.
- `Food` and `Parking` are also names elsewhere (quick button, card): click them only while the mode list is open, and check the legend.
