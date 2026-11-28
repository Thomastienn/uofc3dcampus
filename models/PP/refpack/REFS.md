# PP - Physical Plant (UCalgary building 17, 3838 24 Avenue NW)

Reference pack for `models/PP/build.py`. Frame: model metres, +X east, +Y north, origin = OSM
way/25619408 vertex-mean centroid, z = 0 = floor 01. Tags: [seen] in a photo (all view-only here),
[plan] read from the UCalgary plans, [inferred] deduced, not seen.

## Sources

- Plans: B1, 01, M1 (`plans/*.png`, `plans/outlines.json`). B1 and 01 cover the whole footprint;
  M1 is a 12 x 6 m mezzanine in the north-west corner of the north block.
- Esri World Imagery (view-only): roof layout, loading-dock canopy, rooftop units.
- UCalgary facilities hero photo (view-only): west loading dock.
- No committable photo exists (see `refs/SOURCES.md`).

## Placement

- Plan 01 outline vs OSM IoU 0.777 (below 0.85). Best-IoU translation of the plan is
  (+1.5 m E, +2.0 m N), IoU 0.860; build.py applies it (`SHIFT`).
- The plan shape is used instead of the OSM ring: OSM ends the office wing at x = 37 m, but the
  roof in imagery and the plan both run to about x = 42 m. Imagery roof agrees with the plan's
  overall size (76 m E-W) within 1 m.
- Not modelled: the OSM tail south of the wing (x 6.7-12.5, y -21..-32). The B1 plan shows a
  below-grade passage there and imagery shows only trees, so only the at-grade vestibule 100Z is
  modelled. The OSM west bump (x -36.7..-34.5, y 21-36) is the loading-dock canopy (modelled as a
  canopy, not as a wall).

## Massing

- Two blocks joined by a connector [plan][seen in imagery]:
  - North block, 47.5 x 39 m, high-bay shops and stores (rooms 155, 157, 159) with offices
    120A-K along the east wall [plan]. Roof 6.5 m, parapet to 7.0 m [inferred: the mezzanine M1
    needs a tall floor; the dock photo shows wall continuing above a ~5 m canopy].
  - Connector (x -5..5) and office wing, 46 x 16 m plus two stair bumps [plan]. Roof 4.5 m,
    parapet to 5.0 m [inferred: one storey of offices].
  - Basement B1 under everything [plan], not exposed except at the west dock: lot ~1.2 m below
    floor 01 there [seen: dock platform height] -> north block walls start at z = -1.2.
- Flat membrane roofs, light grey [seen in imagery]; two small units on the north block and two
  on the wing [seen in imagery, heights inferred].

## Faces

- West (north block): loading dock, dark canopy ~4.5 m deep over y ~22..38, dock platform,
  overhead doors [seen]. Door count (4) [inferred]. Exposed-aggregate beige-grey precast walls
  [seen] -> `cream_precast` tinted (0.80, 0.78, 0.72).
- East (north block): punched office windows along 120A-K [plan; windows inferred].
- North (north block): plain precast, one overhead door [inferred].
- South (north block, west of connector): plain precast [inferred].
- Office wing, all faces: one storey of punched windows (`precast_punched_25`) [inferred from the
  office layout in the plan]. Entrance vestibule 100Z on the south side with storefront glazing
  [plan; glazing inferred].
- Stair bumps: same as the wing [inferred].
