# CCIT reference pack

Calgary Centre for Innovative Technology, University of Calgary. Research building of the
Schulich School of Engineering, opened 2000-2002 (UCalgary archives photo of the official
opening). Architect not found. Neighbours: END to the NE, ENE to the SE, CSSH to the S.

Marks used below: **[seen]** = visible in a listed photo. **[plan]** = read from the floor
plans in `plans/`. **[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/270493215
(51.0803784, -114.1334904).

## Photos

Free photos of CCIT are scarce. Commons (UCalgary categories, Daderot set) has none at ground
level; KartaView images near the site are mislocated or unreadable. Only the oblique aerial
shows the building.

| File | Source | Licence | Face / viewpoint | Features |
|---|---|---|---|---|
| ../refs/ref1_qyd_aerial.jpg | Commons File:UofC-Aerial.JPG (Qyd) | CC BY 2.5 | S faces of the W wing and the E block, from high in the SSE, winter, ~2 km | Wing = 3 roof strips; centre strip one storey taller with full-height glazing on its S end; glazed SW stair tower with lit floors; E block S face cream, lower part at W, taller blank part at E |
| ../refs/view_only/vo_esri_aerial.jpg | Esri World Imagery | view only | Vertical | L-shaped roof plan; wing roof in 3 strips with units on the centre strip; mech units on the NW block roof; recess in the N face; no courtyard |

## Plans (UCalgary floor plans, derived outlines only)

`plans/outlines.json`, floors B2, B1, 01, 02, 03, P1.

- B1, 01, 02 sit on OSM (B1 IoU 0.868). 01 and 02 are low against OSM (0.56, 0.64) only
  because of large slab holes in the E block: there is no floor 01/02 slab over
  x 10..33, y 2..31 or x -4..10, y 2..19 (B2 pit there). Read as a high bay.
- **03 is misplaced** in layout.json: IoU 0.127. Its sheet is shifted about +25.0 m east,
  +0.4 m north (the neighbour buildings on the sheet are shifted the same way). Corrected in
  build.py by (-25.0 + 0.8, -0.38 - 0.3) m; the shifted outline then matches the 3-storey
  region with IoU 0.93.
- **P1 is misplaced** too (IoU 0.095). Two small wall notches on the P1 outline match notches
  on the 03 and 01 outlines; offset (-22.2, -5.37) m, plus the same (+0.8, -0.3) m plan-to-OSM
  shift = (-21.4, -5.67) m.
- Plans vs OSM: walls agree within about 0.9 m. OSM is used for every outer wall.

## Massing

| Item | Value | Source |
|---|---|---|
| Footprint | OSM way/270493215 | OSM |
| W wing + neck + NW block (x < -7, or x < -2.6 north of y 2.4) | 3 storeys | [plan] 03 outline; [seen] ref1 (3 punched windows stacked on the SE strip) |
| Storey height | 4.5 m, parapet 0.9 m, wing top 14.4 m | [seen] ref1 face/width ratio, rough |
| Penthouse strip on the wing, x -25.6..-14.9, y -48.6..5.4, and box on the NW block x -17..-3.5, y 2.7..17.35 | 6.0 m above the wing roof + 0.5 m parapet, top 20.0 m | [plan] P1; [seen] ref1 (strip one storey taller); height [inferred] from ref1 |
| E block S and E ring (LOW) | 2 storeys, top 9.9 m | [plan] 01/02; [seen] ref1 (lower W part) |
| High bay x 11.2..33.4, y 2.1..30.8 | same top as the wing, 14.4 m | [plan] slab hole; [seen] ref1 (taller blank E part); exact height [inferred] |
| Rooftop units on the NW block | two 2.2 m boxes | [seen] Esri vertical; size [inferred] |
| Ground | flat, z 0 = floor 01; B1/B2 fully buried | [inferred] |

## Faces

- **S (wing end)** [seen ref1]: cream precast with punched windows on the side strips;
  full-height grey glazing across the penthouse strip; glazed SW stair tower jutting ~3 m.
  Tiles: precast_punched_25 tinted cream, curtain_grey.
- **S (E block)** [seen ref1, low detail]: cream precast. Lower part punched windows
  [inferred], high-bay band blank cream_precast.
- **W (wing, faces the parking lot)** [inferred]: same punched precast as the S end.
- **E (wing, faces the lawn)** [inferred]: same.
- **N (NW block, recess, high bay)** [inferred]: same punched precast; high-bay top band blank.
- **E (E block)** [inferred]: same.
- Entrances, canopies, signage [inferred: not modelled, positions unknown].
- Penthouse walls: metal_panel_h, light [inferred].

## Camera

ref1 uses a hand-set far camera (bearing 170 deg, ~36 deg down, 470 mm). The point fit
(`REF1_PTS`) drifts to a near camera with rms ~15 px because the aerial is blurry at this
crop (each storey is ~3 native px), so the cmp is a rough check of massing only.
