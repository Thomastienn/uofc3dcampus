# Vehicle references and credits

All cars are low-poly shapes drawn in code (`build_vehicles.py`, `kinds_*.py`, `carshape.py`, `cartrim.py`). No images
are stored and no maker's badges are drawn; the two campus fleet kinds carry the lettering of the real fleet. The
references below were used for proportions, frequencies, colours and liveries.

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
- **Body shapes** (photos viewed, not stored; Wikimedia Commons unless said, seen 2026-12-23): Toyota RAV4 XA50
  front and rear (File:Toyota_RAV4_2019_(XA50)_CUV_Quarter_Front.jpg, File:2019_Toyota_RAV4_Adventure_in_black,_rear_right.jpg)
  for the compact SUV: black cladding round the arches, lamp height, skid plate; Ford F-150 2021
  (File:2021_Ford_F-150_(fourteenth_generation)_front_view_01.png) for the pickup: tall lamps beside a slatted grille, crew cab
  with a 5.5 ft box; Tesla Model Y 2025 (File:Tesla_Model_Y_(2025)_MYLE_Festival_2025_DSC_9565.jpg) for the EV: closed nose, dark
  roof and wheels. Other kinds: general knowledge of the class and the published dimensions [inferred].
- **Campus Security SUV** (`security_car`) [seen, ucalgary.ca/risk/campus-security/about-us, photo `_MG_9327`, 2019, through the
  Wayback Machine]: Explorer-class SUV, white with black cladding, a yellow over orange-red stripe, CAMPUS SECURITY and the
  university shield on the doors, fleet number 141 on the fender, light bar with clear lenses. It was a sedan before.
- **Facilities pickup** (`service_pickup`) [livery seen, ucalgary.ca news of 2018-10-24 on the electric fleet cars]: plain white,
  shield and UNIVERSITY OF CALGARY on the front door, fleet number 502 on the fender. That photo shows a hatchback; the same
  livery on a pickup, and its amber light bar, rack and toolbox, are [inferred].
- **Dinos car**: no photo of such a car was found. It is an easter egg in the Dinos athletics colours, red and gold, with the word
  DINOS; the livery is [inferred].
- **Plates**: Alberta issues a rear plate only, white with red characters; the characters are plain blocks.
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
