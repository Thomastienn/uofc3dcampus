# PP - Physical Plant (UCalgary building 17, 3838 24 Avenue NW)

Reference pack for `models/PP/build.py`. Frame: model metres, +X east, +Y north, origin = OSM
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
- Stair bumps: same as the wing [inferred].
- Colour: warm grey exposed aggregate [seen], `cream_precast` tinted (0.76, 0.75, 0.72).
