# MEB reference pack

Mechanical Engineering Building (MEB, building 6, 40 Research Place NW), University of Calgary.
Built 1978 by Petro-Canada in the University Research Park and later donated to the university
(~60 000 sq ft); houses Mechanical and Manufacturing Engineering (Schulich). Renovated 1998 and 2018
(red canopy, white panels; the precast skin stayed).

Marks: **[seen file, date]**, **[aerial]** = City of Calgary aerial, Sep 2026, **[lidar]** = NRCan HRDEM 2020,
**[plan]** = floor plans in `plans/`, **[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/23647433
(51.0822312, -114.1304339). z = 0 = L1 floor, E loading yard, 1109.33 m; LiDAR script heights + 0.25 m.

## Sources

- `../refs/view_only/uc_hero.jpg` (UCalgary page; path 2020-04, taken after the canopy of 2018 was up): W and S faces
  round the main entrance, from the **SW**. Camera fitted to 47 points of the OSM ring, rms 2.7 px: position (-39.3, -21.2),
  eye z 4.5. Every width and height below marked uc_hero comes from that fit (about 0.1 m).
- `../refs/ref1_kv_ne.jpg` (KartaView 28332540, 2017-04-19, CC BY-SA 4.0): NE stair tower, N face corner of the E block, wing E
  face. Camera fitted to 9 points (4 px); it confirms tower 24.45, bar 20.45 and wing 6.55. Cmp: `../renders/cmp_ref1_kv_ne.jpg`.
- `local/remodel/aerial_2026/MEB.jpg` (City Pictometry tiles, Sep 2026, view only): roofs, canopy outline, forecourt. Roofs lean
  about 0.17 m W per metre of height.
- LiDAR 2020 (`_tools/lidar_heights.py`), City 3D Buildings struct 1006144 (ground 1109.33 E, 1113.24 N; roof max 1137.52).
- No Street View or Mapillary here. New search 2026-12-21 (web): no exterior photo from 2020 or later on the ground.

## Plans and placement

- F01-F05 sit on the OSM ring within about 1 m. F06 (`602V`, stairs, duct corridors `604V` and `606V`) is the plant storey over
  the west block. **F07 is misplaced on the sheet**: moved by (-20.6, -8.4) it matches the LiDAR 28.1 m roof
  (x -23.7..-4.5, y -3.7..5.5) and the middle stair. (The earlier guess (-6, -12.5) put the penthouse over the bar centre: wrong.)
- M1 is a mezzanine inside L1.

## Massing

| Part | Top z | Source |
|---|---|---|
| Bar, L1-L5 at 4.0 m | 20.45 | lidar 20.2, uc_hero (four ribbons above the entrance storey line, coping over L5) |
| W stair tower, E stair tower (L-shaped, two shafts) | 24.45 | lidar, F06, ref1 |
| Plant storeys on the west block, S 9 m | 28.35 | lidar, F06, F07 |
| Its N part: dark roof sloping from 28.35 down to 24.0 at the N face | | lidar rows, aerial |
| Middle stair tower | 29.3 | lidar |
| Duct corridors on the bar roof, dark sides | 22.6 | lidar, F06, ref1 (dark wall over the N coping) |
| Lab wing | 6.55 | lidar 6.3, ref1 |

## Facade (uc_hero, heights above each floor)

- Ribbon window 0.70-2.05, plain precast strip, dark ridged band -0.07-0.28 that wraps every step, plain spandrel up to the next
  band. Panes about 0.74 m. A dark fluted panel at each outer corner (1.3 m on the long side, 0.5 m on the return), one of 1.5 m
  in the middle of a long run, 0.75 m of precast at inner corners. Returns: 2.15 m of glass next to the corner.
- Corner bays (OSM steps of about 2.5-2.9 m): glass runs down to the band.
- Blank stair tower: two joints per storey. L1 on the S is blank below the band [seen at the W end, rest inferred].
- E tower, E face: small windows on L3-L5 near the inner corner [seen ref1 (two), aerial (three)].
- N face, E part of the S face, W end of the N face: the same system carried over [inferred; ref1 shows the NE corner agrees].

## Main entrance (S, at the SW corner of the west block)

- Red canopy, wedge-shaped in plan: corner (-26.5, -6.2), 0.7 m out at its E end, runs back along the W return; z 6.72-7.45, white
  soffit; red leg x -12.4..-11.4 [seen uc_hero; F02 and aerial show the same wedge].
- White metal panels from the canopy to the L3 ribbon, on the S face and the W return, and a white strip E of the leg.
- Under it: light grey panels, dark grey panels at the corner and x -17.4..-15.9, windows z 4.55-6.1, dark double door
  x -23.1..-20.8 in a recess (the older model had it 5 m too far E). Leaf count 2 [inferred].
- Forecourt with a curved edge [aerial], smaller than the real one. The three steps of uc_hero are not in the aerial of 2026.

## Other doors

- N door on the parking side, L2 [inferred]: position and look unchanged, no photo.
- Wing E face: two 4 x 4.5 m loading doors [inferred, skips hide the wall in ref1]. Wing S windows [inferred].

## Roof plant [aerial, heights lidar]

Two fan units with two round stacks each (top 26.2), two chillers N of the W corridor, one air handler on the wing beside the E tower.

## Known gaps

- The app digs its ground down to L1 (`data/terrain.json`, building base) round the whole building, so L2 at the S and N doors stands
  about 4 m above the drawn ground; in reality lawn and parking lie at L2 on the W half. The forecourt and the N terrace are blocks.
- Not modelled: planter, bollard sculpture, name sign, small roof vents, four beams beside the SE stair (purpose unclear).
