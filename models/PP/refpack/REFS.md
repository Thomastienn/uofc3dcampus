# PP - Physical Plant (UCalgary building 17, 3838 24 Avenue NW)

Reference pack for `models/PP/build.py` (archkit remodel; the old modelkit build is in git history). Frame: model metres, +X east, +Y north, origin = OSM
way/25619408 vertex-mean centroid, z = 0 = floor 01. Tags: [seen] in a photo, [lidar] from the
City of Calgary 3D buildings, [plan] read from the UCalgary plans, [inferred] deduced, not seen.

## Sources

- Plans: B1, 01, M1 (`plans/*.png`, `plans/outlines.json`). B1 and 01 cover the whole footprint;
  M1 is a 12 x 6 m mezzanine in the north-west corner of the north block.
- `refs/ref1_n.jpg` (KartaView, CC BY-SA): north face, looking west from the north road.
- `refs/ref2_nw.jpg` (KartaView, CC BY-SA): west face and loading dock from the north-west lot.
- City of Calgary 3D Buildings (struct 1401353): roof max and ground min/max elevations.
- View-only: Esri World Imagery (roof), UCalgary facilities hero photo (west dock, close up),
  more KartaView frames (north road, east approaches: trees hide the east faces).

## 2026-12-21 update (wins over the older sections below)

Photos, all UC Geospatial photospheres of Sep 2026, view-only: `sv_main_s_close`, `sv_stair_e`, `sv_stair_e2`, and three new
ones from the east lot: `sv_e_lot`, `sv_e_sw`, `sv_e_zoom`. Heights: NRCan 1 m LiDAR 2020. Roof: Esri 2024-08-29.
Two tries for a recent pano of the north road and the west lot found none.

- Heights [lidar]: roof 1123.47 m north block, 1119.47 m wing = z 8.1 / 4.1; roof edges 8.15 and 4.35 (were 7.8 and 5.0).
  Connector edge 5.0 [lidar 0.4-0.8 m above the wing; seen higher in sv_e_sw]. East lot z -3.8, south lawn about -1.8 [lidar].
- Wing long faces [seen sv_main_s_close, sv_e_sw]: groups 2.8 m wide every 4.55 m, 0.5 / 1.1 / 0.5 m panes between square
  concrete fins, glass z 1.15-3.1, pale lime panel z 0.5-1.15, smooth band z -0.5-0.5, B1 windows below (low on the south
  side, z -3.1 to -0.5 on the north side), aggregate panels 1.75 m between groups. North face: 6 groups and a pair at the
  east end after a blank panel [seen]. South face: same grid [seen for 5 groups]; east pair and the part west of the entry [inferred].
- Fascia [seen]: smooth concrete, wing 1.0 m, north block 1.65 m, 0.22 m proud [inferred], pale metal flashing 0.3 m.
- North block east face [seen sv_e_zoom]: 7 bays of 5.5 m between flush concrete ribs; six 0.95 m windows with lime panels in
  bays 2-4 (from the south); smooth band z -0.2-0.8; B1: garage doors in bays 2, 3, 4, narrow dark windows, and in bay 6 a
  brick infill with a dark door pair, one window and a pale sign panel (text left out). Doors drawn closed.
- Connector east side [seen sv_e_sw]: four lights between concrete posts, projecting band with pale top at z 0.5-1.6, glazed B1
  entry with a dark door pair below it. Projection 0.9 m, recess 0.6 m, leaf 1.0 m [inferred].
- Wing east end [seen sv_stair_e, sv_stair_e2]: the bump is blank; a slot window (0.65 m) with lime panel and a B1 window left
  of it; the exit is a single dark door on the SOUTH side of the bump, in the corner, floor z -1.7 (it was on the east side).
- South entry 100Z [plan outline, seen sv_main_s*]: a vestibule 4.4 x 3.5 m in front of the wing, own flat roof at z 3.0 and
  fascia, door pair with side lights. The plan, the size of the door in the photo and its lower roof line agree; the
  "recess in the wall" reading below was wrong. Ramp 4 m wide, 8.5 m long [seen], drop 0.7 m [lidar]; flat steel plate rail on
  the east, barred railing on the west [seen]. The paver apron is left out: the drawn ground rises there.
- Colour: aggregate and concrete tinted to a cool light grey against the sunlit wall of sv_main_s_close.
- Roof [Esri 2024-08]: north-south expansion rib, three low units and seven vents on the north block, two units on the wing;
  unit heights [inferred].
- North face, west face, connector west side, wing west end: no photo after 2018. North and west keep the panels, ribs, dock
  and doors of the 2017-2018 photos and get the same fascia; the north floor band [inferred from the east face]; the west end of
  the wing mirrors the east end [inferred from the plan].

## Placement

- Plan 01 outline vs OSM IoU 0.855. layout.json places CDC and PP as one group, fitted on CDC,
  so the PP plan sits ~1.2 m east of OSM. build.py moves it (-1.17 m E, +0.28 m N) (`SHIFT`),
  the best-IoU placement (0.860).
- The plan shape is used instead of the OSM ring: OSM ends the office wing at x = 37 m, but the
  roof in imagery, the plan and the City 3D-building outline (x -35..45) all run to about 42-45 m.
- Not modelled: the OSM tail south of the wing (x 6.7-12.5, y -21..-32), a below-grade passage
  in B1. The OSM west bump (x -36.7..-34.5, y 21-36) is the loading-dock canopy.
- KartaView GPS fixes are 10-30 m off and their headings up to 30 deg off; the ref cameras are
  set by hand from the photo vanishing points (`CAMERAS` in build.py).

## Heights (photo- and LiDAR-measured)

- City 3D buildings [lidar]: roof max 1123.28 m at (9.5, 3.5) (north block, south edge), ground
  1115.41 m at the south entrance (7.8, -25.1), ground 1111.40 m at the north block's south-east
  corner (15.6, 3.6). Floor 01 is taken as the south-entrance grade, 1115.4 m.
- North block parapet top +7.8 m [lidar]; ref2 agrees: wall top to dock floor is about 7.2-8.6 m
  against the 3.0-3.6 m overhead doors [seen]. Was 7.0 m [inferred].
- Grade falls ~4 m to the north-east [lidar]: B1 stands at grade on the east lot and along the
  north road. Walls now start at -4.1 m (B1 floor). Was -1.2 / -0.6 m.
- West dock lot ~1.2 m below floor 01 [seen: dock platform height in the hero photo].
- Office wing parapet top +5.0 m [inferred]: no photo of the wing, and LiDAR gives only the max.

## Massing

- Two blocks joined by a connector [plan][seen in imagery]:
  - North block, 47.5 x 39 m, high-bay shops and stores over B1 [plan], flat roof with a
    projecting fascia band ~1 m deep at the top [seen: north and west faces].
  - Connector (x -5..5) and office wing, 46 x 16 m plus two stair bumps [plan], one storey over
    B1 [inferred height]. B1 offices 010A-N face the east lot [plan]; their windows [inferred].
- Flat membrane roofs, light grey; the north-block roof has a N-S seam [seen in imagery, not
  modelled]; two low units on the north block (below the parapet top, as LiDAR max is at the
  edge) and two on the wing [seen in imagery, heights inferred].

## Faces

- North (north block) [seen, ref1]: blank exposed-aggregate precast panels between full-height
  pilasters (~5.8 m bays), fascia band at the top, a row of B1 windows at grade behind a fence.
  Door at the west end [inferred].
- West (north block) [seen, ref2 and hero]: dark canopy on struts over the dock at ~4.2-5.0 m,
  overhead doors, dock platform, beige-grey exposed-aggregate panels with deep joints, fascia
  band. Door count (4) [inferred]; breeze-block screen at the dock's south end [seen, not modelled].
- East (north block): B1 windows at lot level [plan: rooms along the east wall; windows inferred],
  punched office windows on floor 01 along 120A-K [plan; windows inferred].
- South (north block, west of connector): plain precast [inferred].
- Office wing, all faces: one storey of punched windows (`precast_punched_25`) [inferred from the
  office layout in the plan]; B1 windows on the north face [inferred]. Entrance vestibule 100Z on
  the south side with storefront glazing [plan; glazing inferred].
- Wing south face [seen sv 2026-09]: ribbed grey-tan aggregate panels between cream pilasters at ~2 m bays,
  tall narrow upper windows (1.0 x 2.3 m) and small low horizontal windows (1.0 x 0.7 m), flat roof with thin
  pale fascia; modelled on edges 11-13. Dark window glass [seen]. East end bump: tan aggregate, one narrow
  window slot [seen, not modelled]. Other wing faces [inferred].
- Stair bumps: same as the wing [inferred].
- Colour: warm grey exposed aggregate [seen], `cream_precast` tinted (0.76, 0.75, 0.72).

## Entrances (archkit remodel)

No OSM entrance node sits on the plan outline; osm_paths.json / `osm_doors.py PP` gives (OSM frame,
node ids not looked up, Overpass blocked): `entrance=staircase` at (36.9, -17.8) on OSM edge 18
(u 0) and two `entrance=exit, door=hinged` at (-20.1, -22.9) and (-20.2, -35.5), 15-21 m from the
footprint (not PP: left out, not photographed). Eye-level photos exist only for MAIN and the east exit.
- Main 100Z, south face of the wing [seen sv 2026-09, UC Geospatial photospheres, view-only
  `refs/view_only/sv_main_s*.png`]: no projecting vestibule; the pair of glazed leaves with dark frame
  (2 leaves [seen], leaf width 1.1 m [inferred]) sits in an entry recessed ~0.9 m (one leaf) under a flat
  slab canopy with thin pale fascia [seen], no transom [seen], dark glass [seen]. Straight ~1.6 m
  concrete ramp with steel pipe rails on both sides rising 0.6 m to the door, brick paver apron at its
  foot [seen]; ramp length 7 m, drop 0.6 m, canopy depth 1.4 m [inferred]. Camera `ent_s`; Street View
  match `sv_main_s`, `sv_main_s_close` (`renders/view_only/`, not committed); before/after
  `renders/cmp_ent_s_before_after.jpg`. The old 4.4 x 3.5 m vestibule box [plan room, inferred] was removed.
- Stair-bump exit on the wing's east end [seen sv 2026-09, `sv_stair_e*.png`]: dark single door at ground
  level on a flat concrete path, in a shadowed recess (0.5 m) at the wall corner, no steps [seen].
  Door leaf width 0.9 m, dark leaf colour [inferred]. OSM staircase node about 6 m east. Camera `ent_e`.
- West dock: 4 overhead doors 3 x 3.6 m, ribbed silver [seen: ref2 and hero photo; count inferred]
  on a platform 1.2 m above the lot [seen], dark canopy at 4.2-5.8 m on 3 struts [seen, struts
  inferred]. Camera `ent_w`.
- North service door u 30-34 m, z -1.2 [inferred]. Camera `ent_n`.

## Remodel notes

- Materials: aggregate walls (`cf_aggregate`, tint 0.64 0.62 0.60 so the render reads warm grey
  [seen]), cream precast pilasters and fascia, grey coping, `cf_roof_grey`, blue glazing.
- Wing parapet 5.0 m, B1 window rows, office windows, rooftop units: [inferred] as before.
- The ref1 camera (north road) was hand-set for the old build and does not frame the wall well
  now; ref2 matches the wall top and window row of the south-west dock end only roughly.

## Still [inferred] (no photo)

West dock doors count and door look (ref2/hero show them, count not resolvable); north service door;
the two OSM exits west of the footprint (not modelled); wing parapet height; wing north/east faces;
leaf widths, ramp length, canopy depth; rooftop unit material (grey concrete slot).
