# MEB reference pack

Mechanical Engineering Building (MEB, building 6, 40 Research Place NW), University of Calgary.
Built 1978 by Petro-Canada in the University Research Park and later donated to the university
(~60 000 sq ft); houses Mechanical and Manufacturing Engineering (Schulich). Renovated 1998 and 2018.

Marks: **[seen]** = visible in a listed photo (all photos are view-only, see `../refs/SOURCES.md`),
**[plan]** = read from the floor plans in `plans/`, **[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/23647433
(51.0822312, -114.1304339). z = 0 = L1 floor (E loading yard; the S/N entrances are at L2, z 4.0).

## Photos

- `../refs/ref1_kv_ne.jpg` (KartaView 28332540, CC BY-SA 4.0): from the east road NE of the wing,
  looking S. Wing E face, NE stair tower of the bar. Cmp: `../renders/cmp_ref1_kv_ne.jpg`.
- View only (`../refs/view_only/`): `uc_hero.jpg` (UCalgary, S face of the west block, L2 entrance;
  cmp in `../renders/view_only/cmp_vo_hero.jpg`), `sat_esri.jpg` (Esri World Imagery, 150 m square,
  EPSG:3857, roof layout).
- Height data (not a photo): City of Calgary Open Data "3D Buildings - Citywide" (cchr-krqg),
  struct_id 1006144 (one polygon = OSM ring). Ground 1109.33 at (46.8, 12.0) (wing E face, loading
  yard), 1113.24 at (-12.4, 11.6) (bar N face); roof max 1137.52 at (-4.2, -4.1) (penthouse).

## Plans and placement

- F01 matches OSM (IoU 0.92). F02-F06 were misplaced (~13 m NE) in the old layout.json; after
  its fix they sit inside OSM (96-99 %). **The F07 sheet is still misplaced**: same shape and scale,
  shifted north-east; offset to apply to the plotted outline about (-6, -12.5) m.
  F06 and F07 sheets have a different mpp; their sizes are only approximate.
- F01: stepped bar (W-E, south face stepping south toward the E) plus a N-S wing along the E
  (x 29..46, y -19..39). [plan]
- F02: bar plus the S end of the wing (offices over the lab). [plan]
- F03-F05: bar only, east end stepping over the SW corner of the wing to x 33. [plan]
- F06: sheet shows only part of the level (west block plus a strip, 435 m2 vs 899 m2 on F05,
  doubtful mpp). Not used: the hero photo shows L6 on the bar east of the west block too. [seen]
- F07: mechanical penthouse over the bar centre with rooftop units (satellite). Modelled at
  x -8.5..9.4, y -6..4.8 (F07 shape moved ~3 m north toward the lean-corrected satellite outline),
  z 24-28. [plan + satellite, top from City 3D data]
- M1: mezzanine inside L1, no exterior effect.

## Heights

- Storey 4.0 m: City ground on the N face (1113.24) is 3.9 m above the E loading yard (1109.33),
  i.e. one storey, L2 at grade on the N. [City 3D data]
- Bar and west block L1-L6, roof z 24, parapet 0.6. The hero photo shows L2 (entrance) plus L3-L6
  above the S grade on the west block and on the stepped part east of it. [seen, view-only photo]
  The first pass had the bar at L1-L5 (z 20) and only the west block at L6.
- Penthouse z 24-28: City roof max 1137.52 - E grade 1109.33 = 28.2 m. [City 3D data]
- Wing 8.0 m plus 0.6 m parapet: KartaView ref1 shows one tall blank storey; ratio to the bar
  matches the cmp. [seen, approximate]
- Site slope: L1 exposed only on the E (loading yard); L2 at grade on the N (parking) and on the S
  entrance. The model keeps z = 0 at L1 and adds a concrete grade terrace along the whole S face of
  the west block. [City 3D data + seen (S)]
- Satellite lean on this Esri tile is about 0.25 m WEST per metre of height (east facades visible;
  wing E roof edge 1.6 m and west block W roof edge 6 m west of the ground outline), unlike the
  0.37 m east measured elsewhere on campus. Roof outlines were corrected for it.

## Faces

- **S face, west block**: beige precast panels with dark ribbon windows, projecting precast bays;
  glazed L2 lobby under a red band that spans almost the whole face (x -24..-9.4), red leg at the
  x -9.4 step. [seen, view-only] Tiles: `ribbon_window` tinted
  beige, `storefront`, red = tinted `neutral`.
- **S face, stepped east part**: same precast/ribbon system, L2-L6, rooftop stacks. [seen near the
  west block in uc_hero; further east inferred]
- **N face, W face**: same system. [inferred: no photo found]
- **E lab wing**: blank beige precast E face with a darker top fascia [seen, ref1]; loading doors on
  the E face [inferred positions]; ribbon windows on the 2 storeys at its S end [inferred].
- **Bar NE corner**: tall blank stair tower rising slightly above the roof [seen, ref1; not modelled].
- **Roofs**: light grey membrane on all levels [seen, satellite]; rooftop units shown as the
  penthouse box [inferred simplification].

## archkit remodel (3 LOD tiers, 8 library materials)

- Facade [seen uc_hero S face; other faces inferred]: cream precast (`cf_precast_cream`) with dark
  ribbon windows (`cf_glass_dark`, recessed 0.2 m, mullion 1.7 m), piers between window bays (0.9 x 0.3 m,
  slightly darker tint) and dark slab bands (`cf_trim_dark`) between piers at each storey line. Window
  pitch 4.8 m / width 3.4 m is [inferred] from the hero photo; projecting bays are modelled as piers only.
- Main entrance [seen uc_hero]: S face of the west block (wall u 6.4..9.4 of 15.1 m): recessed (0.8 m)
  double door with transom in a glazed L2 lobby (u 0.6..14.6, z 4-7), 3 steps with two handrails, opener
  post, terrace (`cf_concrete_grey`, top z 3.5, 5 m deep) in front. Door position along the face from the
  hero pixel ratio [inferred]; no OSM entrance node exists in `data/osm_paths.json` and Overpass was
  unreachable (IP banned), so no node id. Red portal band z 7.0-7.9 projecting 0.6 m over u 0.3..14.9 with
  a red leg at the x -9.4 step [seen]: `cf_trim_white` tinted (0.80, 0.10, 0.08).
- N entrance [inferred]: N face of the west block, L2 at grade on the parking side (City 3D ground 3.9 m
  above the E yard); double door, 1.8 m canopy, 3 steps. No photo, no OSM node.
- Wing E face [seen ref1 blank + dark top fascia; door positions inferred]: two 4 x 4.5 m loading doors
  (service, `cf_trim_dark` panels) with small canopies, fascia band; wing S face ribbon windows on 2 storeys.
- Rooftop units [inferred]: 2 boxes on the bar roof (hi tier) plus the penthouse (`cf_rooftop_mech` louvre
  band z 25.6-28).
- Pass 2026-12-10 vs uc_hero [seen uc_hero 2026-12-10]: white panel strip (`cf_trim_white`, z 7.9-8.9) above the
  red band; grey cladding piers (tinted `cf_concrete_grey`) either side of the door zone; glazing W of the door
  is a dark strip, E of it a low dark ribbon only (z 4.9-6.2); steps widened (door zone +-1 m), 3 low treads,
  rails removed (none visible); S-face upper storeys: every 2nd window column is a projecting bay (0.5 m,
  dark-reveal `cf_trim_dark` box, glass face), flat ribbon windows between [seen]; the splay (angled sides)
  is [inferred] not modelled. Wall/trim/roof colours (beige precast, dark bands, grey roof) already match.
  Window pitch/width stay [inferred] on S (photo shows bays about 1 per 4.8 m, close). Street View and
  Mapillary have NO imagery here, so no `ak.sv_cam` view could be set; `vo_hero` (uc_hero camera, hand
  placed) is checked in `renders/view_only/cmp_vo_hero.jpg` (not committed).
  Still [inferred]: door leaf count (2), transom, frame colour (dark, photo only shows dark glass), N entrance,
  E loading doors, all faces except S of the west block.
- Cameras: `ent_S`, `ent_N`, `ent_Eload`, `ref1_kv_ne` (rough, not fitted); view-only `vo_hero`.

## Not modelled

Projecting precast bays and chamfered corners (too small), stair towers (SW and NE, seen), exhaust stacks, the
F01 link stub north of x -6..-3 (not in OSM).
