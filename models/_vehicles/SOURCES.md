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
- **City bus** (`build_bus.py` with `bus_kit.py`, `bus_body.py`, `bus_kinds.py`, `bus_arboc.py`; `buses.blend`,
  `buses.json`) is the Calgary Transit fleet in the regular red, white and taupe livery (red front cap, roof band,
  waist band and rear fairing, black window band; Calgary Transit red is Pantone 186): `bus_nova_cng` (Nova Bus LFS
  CNG with the roof tank pod, most of the fleet), `bus_nova` (LFS diesel), `bus_xd40` (New Flyer Xcelsior XD40),
  `bus_d40lf` (New Flyer D40LF in the old sky, magenta and navy three-stripe livery), `bus_xd60_front` and
  `bus_xd60_rear` (the two sections of the XD60 artic with a grey bellows) and `bus_arboc` (ARBOC Freedom shuttle on a
  Chevrolet Express cutaway). Dimensions (lengths, widths, heights, wheelbases) come from the New Flyer Xcelsior
  brochure, Nova Bus specifications and Wikipedia; door, sign and livery positions are estimated from photos.
  Reference photos: James L. Bures, barp.ca (viewed only, not stored). Fleet counts: transit55.ca. Route numbers and
  destinations are drawn by the viewer on the dark sign panels listed in `buses.json`. No logos, fleet numbers or
  advertising.
- **Sidewalk plow** (`build_plow.py`, `plow.blend`) is the generic compact four-wheel tractor class cities and campuses
  run on sidewalks and pathways in winter: boxy glass cab, short engine hood, front blade wider than the tractor,
  amber beacon. Proportions (about 3.0 m long, 1.5 m blade, 2.1 m tall) are estimated from public photos of such
  machines; no single make is modelled. Plain municipal orange, no makes, logos or lettering.
