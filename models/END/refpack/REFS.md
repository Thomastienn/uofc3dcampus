# END reference pack

Engineering Block D, Schulich School of Engineering, University of Calgary. 1960s block of the
original engineering complex (concrete panelling installed on Blocks C and D in 1966, UCalgary
news). Three storeys (F01-F03) over B1, which stands above grade on the N and W faces, and a partial B2. Neighbours: ENE abuts the
south face, ENG (2016) and ENC stand against the east face, CCIT's link meets the west face at
y -1.3..2.4 (modelled by CCIT). The north face and most of the west face are free.

Marks: **[seen]** in a listed photo (all view-only: vo = view_only/), **[plan]** from plans,
**[inferred]** deduced, not seen.
Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/270493218
(51.080514, -114.132644). z 0 = F01 floor.

## Photos

| File | Licence | Viewpoint | Shows |
|---|---|---|---|
| vo_esri_top.jpg | view only | vertical (EPSG:3857 export, 0.1 m/px); roofs lean east | flat roof: pale membrane W of x ~7.5, darker grey E of it; elevator machine room; W wall lean 2.9-3.2 m |
| vo_uc_image-20-aerial_view.jpg | view only | 1983 aerial from the NNW, full 3187 x 2482 | N face: 3 window rows between vertical precast piers, top fascia band; W end wall blank grey precast (a few small stair windows, now behind the CCIT link); flat roof with small units; NW corner ~17 m from grade to parapet |
| ad_dwg6_large.jpg, ad_dwg7_large.jpg | view only | DSAI elevations and sections of Block G | END only as a cut-out in the Block G W elevation; not used for numbers |

Coverage: N face 1 view-only (1983); W face 1 view-only (1983) + Esri lean; roof Esri (2010s) and 1983;
S face (x -13.35..-3.2, the part not covered by ENE) none; E face none (hidden by ENG/ENC).
No committable photo exists, so `refs/` has no images and no camera is fitted to a committed photo.

## Plans

`python3 -I models/_tools/extract_plans.py END`: F01, F02, F03, B1 outlines match OSM, IoU 0.91-0.94,
no offset applied. B2 IoU 0.49 is not a placement error: B2 covers only the south half
(y -8.5..3.3). The F01-F03 north wall is serrated: shallow V bays with thin fins every 3.19 m
(x -11.3 + 3.19 k).

## Massing

| Item | Value | Mark |
|---|---|---|
| Footprint | OSM rectangle x -13.4..18.3, y -8.6..14.3, trimmed to x -13.35..17.33, y -8.50..14.29 to keep 5-8 cm clear of CCIT (x -13.40), ENE (y -8.56), ENG (x 17.41) and ENC (x 17.53) | [plan] + neighbours' glbs |
| Storeys | F01-F03 x 4.0 m, roof 12.0, parapet 0.6 (top 12.6); B1 -4.5..0 exposed on the N and W faces | count [seen] 1983 (3 rows over a lower storey on the W); total height [seen]: (a) 1983 aerial, NW corner vertical 245 px vs the roof edges (affine scale 14.4 px/m) -> 17 m grade to parapet; the camera fit is best at top 12.6 / grade -4.5 (rms 5.0 px vs 6.8 px for the old 11.4 / -1.0); (b) Esri W-wall lean 2.9-3.2 m at ENC's 0.18 m/m -> 16-18 m. Grade at B1 (-4.5) matches ENC's N grade. Storey split 4.0 m [inferred] from ENC/ENB (same 1966 panels) |
| N fins | 9 fins 0.24 x 0.35 m, B1 to parapet top | [plan] serrations, [seen] 1983 piers; the V bays are omitted |
| B1 storey | N face: punched precast as above (darker); W, S, E: concrete | position [seen] (grade); N-face B1 windows [inferred] (trees in 1983) |
| Elevator machine room | x -11.0..-5.9, y -2.9..0.6, 3.1 m above the roof (top 15.1) | position [seen] Esri, lean-corrected, over the plan lift core; height [inferred] |
| Roof | membrane, pale W of x 7.5, grey E of it | [seen] Esri |
| B2 | below grade, not modelled | [plan] |

## Materials

| Face | Tile | Mark |
|---|---|---|
| N | precast_punched_25 tinted (0.86, 0.82, 0.75) as ENE, concrete fins, cream_precast parapet band | [seen] 1983 (light precast, narrow windows between piers) |
| W | cream_precast, blank; concrete B1 | [seen] 1983 |
| S (exposed W part), E | precast_punched_25 as N | [inferred] |
| Roof | roof_membrane (E part tinted grey), grey_mid cap, concrete parapet inner face; machine room cream_precast | [seen] Esri |

## Cameras / cmps (all view-only, `renders/view_only/`)

- `cmp_vo_top.jpg`: near-vertical render vs Esri. Roof outline, the pale/grey split (render 21.2 / 9.5 m,
  Esri 20.7 m pale) and the machine room match after the ~3 m east lean.
- `cmp_vo_1983.jpg`, `ovl_vo_1983.jpg`: mk.fit_camera on 6 points of the 1983 aerial (px at 1140 x 888:
  NE top (17.33, 14.29, 12.6) -> (447.1, 466.8); NW top (-13.35, 14.29, 12.6) -> (583.8, 490.1);
  SW top (-13.35, -8.5, 12.6) -> (646.7, 480.0); SE top (17.33, -8.5, 12.6) -> (525.8, 447.8);
  NW base z -4.5 -> (583.8, 577.7); SW base z -4.5 -> (647.4, 555.2)), rms 5.0 px. Outline, roof and
  W wall line up in the 50 % overlay.

## Neighbours

- ENE: END's parapet top is 12.6 m (roof 12.0), not 10.8/11.4. ENE's 12.3 m north wall is now 0.3 m
  below END's top instead of 0.9 m above it.
- ENF stands ~120 m south (centroid), with ENE between; no END wall faces ENF.
