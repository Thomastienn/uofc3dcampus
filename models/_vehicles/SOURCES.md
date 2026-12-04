# Vehicle references and credits

All vehicle kinds are generic low-poly shapes drawn in code (`build_vehicles.py`, `kinds_*.py`). No
images, logos, badges, names or lettering are stored or reproduced. The references below were used
only for proportions, frequencies and colours.

- **Dimensions** (length, width, height, wheelbase, tyre size) are class averages taken from the
  manufacturers' published specification sheets and the Wikipedia articles for representative 2020s
  models of each class. The class examples are named in the comments of each kind. Classic and
  easter-egg kinds (the 60s/70s fastback, the beetle-style car, the 80s stainless gull-wing car, the
  camper van) follow the published dimensions of their well-known period counterparts.
- **Kind weights** (`variants.json`) roughly follow the Canadian and Alberta light-vehicle mix, which
  is dominated by pickups and SUVs/crossovers. Sources: Statistics Canada new motor vehicle sales
  (table 20-10-0001) and the yearly Canadian best-seller lists in the automotive press. Passenger
  cars are weighted a little higher than new-sales figures, because a university lot holds many
  older student cars.
- **Paint palettes** follow the Axalta Global Automotive Color Popularity Report (North America):
  mostly white, black, grey and silver, some blue and red, and rare green, orange and yellow.
- **Campus kinds** carry no university marks or lettering. The facilities cart and pickup are
  plain white with amber beacons and a reflective stripe. The security car is white with red trim
  in the University of Calgary red. The Dinos car uses the colours of the University of Calgary
  Dinos athletics teams, red and gold.
- **City bus** (`build_bus.py`, `city_bus.glb`, driven by `viewer/src/life/movers/buses.ts`) is a generic
  40 ft low-floor transit bus. Its dimensions come from the New Flyer Xcelsior XD40 and Nova Bus LFS
  specification sheets: 12.2 x 2.59 x 3.2 m, a 7.1 m wheelbase and 22.5 in tyres. Calgary Transit runs
  mostly these two models. Two liveries, from public photos of Calgary Transit buses in service: the
  regular one (red front and roof, white sides, black window band, red stripe, warm grey skirt; Calgary
  Transit red is Pantone 186) and the MAX Orange wrap from the 2019 MAX launch (`city_bus_max.glb`:
  orange upper body and roof, "MAX" on both sides). Route numbers and destinations are drawn by the viewer
  (`viewer/src/life/movers/signs.ts`) on dark sign panels front, kerb side and rear; timetable from the
  Calgary Transit 2025 System Map. No fleet numbers or advertising.
