# Map modes

Colours every building, the car parks or the ground by one thing, with a legend that says what the colours mean.

## Sub-features

- `mode-set` colours the map and shows the legend.
- `mode-off` returns to the plain map.
- `past-years` shows campus as it stood in a year, with a slider on its card.
- `traffic-counts` puts the street counts on the map.

## How to get to it (user POV)

- `Layers` (bottom right), then a tile: Open now, How busy, Study spots, Food, Classroom seats, Who can park or Washrooms, or, in the fold `Buildings and land`, Indoor links, Faculty, Year built, Height, Energy or Elevation. The legend's X goes back.
- The switches under the tiles go with any mode: Past years, Traffic counts, My location while it is on and, on a phone (`'?phone=1'`), Turn with my phone.

## Driving it with ui.sh

Preconditions: baseline.

- **Set.** `$U open ''`, `$U proof map-modes-before`, `$U click button 'Layers'`, `$U click button 'Open now'`, `$U see 'Not known'`, `$U proof map-modes-open`. The legend lists `Open`, `Closed` and `Not known`; on the picture most buildings are green and a few grey.
- **Indoor links.** `$U click button 'Layers'`, `$U click button 'Buildings and land'`, `$U click button 'Indoor links'`, `$U see 'Same colour: joined indoors'`: most of the main campus is blue with white lines through it, buildings that stand alone keep their look. Open with `'?time=23:00'`: nothing is coloured and the card says `No buildings joined indoors at this hour`; with `'?date=07-18'` (a Saturday) there are two groups.
- **How busy.** Open with `'?date=2026-12-30&time=14:00'` (holidays), `$U click button 'Layers'`, `$U click button 'How busy'`, `$U see 'Our guess'`: the legend says `Now` and all that is known is green. `$U click button 'Now'`, `$U click button 'See Mon, Jan 11'`: red, amber and green. The date field takes any day to Apr 13 (`$U fill 'Day' '2027-03-04'`, then Tab): the title and the map are of that day. `$U click button 'Back to now'` is all green again.
- **Off.** `$U click button 'Back to the normal map'` (the legend's X), or `$U click button 'Layers: Open now'`, `$U click button 'Normal'`; `$U gone 'Not known'`.
- **Past years.** `$U click button 'Layers'`, `$U click switch 'Past years'`, `$U see 'Campus in 1960'`, `$U see 'not yet'`: most buildings are orange footprints with the year they came. `$U click button 'Back to today'` brings them back. `$U click button 'Play up to today'` plays them, about 38 s: `$U see 'Campus today'`, then `$U click button 'Close'` flies the map back to where it was.
- **Traffic counts.** `$U click button 'Layers'`, `$U click switch 'Traffic counts'`: tags such as `14,393 vehicles a day, 2013` stand along the roads, none inside a building. The same two clicks take them off.

## Gotchas

- The open button's name changes with the mode (`Layers: Open now`).
- `Open now` reads the pinned clock. To see closed buildings open with `'?time=03:00'`.
- `Food` and `Washrooms` are quick buttons too, and `click` takes those even while the tiles are open: click the tile by its ref from `$U tree` (`$U ab click @e…`), and check the legend.
