# END reference pack

Engineering Block D, Schulich School of Engineering, University of Calgary. 1960s block of the
original engineering complex (concrete panelling installed on Blocks C and D in 1966, UCalgary
news). Three storeys above grade (F01-F03) over B1 and a partial B2. Neighbours: ENE abuts the
south face, ENG (2016) and ENC stand against the east face, CCIT's link meets the west face at
y -1.3..2.4 (modelled by CCIT). The north face and most of the west face are free.

Marks: **[seen]** in a listed photo (all view-only: vo = view_only/), **[plan]** from plans,
**[inferred]** deduced, not seen.
Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/270493218
(51.080514, -114.132644). z 0 = F01 floor.

## Photos

| File | Licence | Viewpoint | Shows |
|---|---|---|---|
| vo_esri_z20.jpg | view only | aerial, roofs lean ~0.33 m E per m of height | flat membrane roof, footprint, elevator machine room, W wall lean (3.0-3.5 m) |
| vo_uc_aerial_1983.jpg | view only | high oblique from the NNW, 1983 | N face: 3 storeys, vertical precast piers with narrow windows; W end wall mostly blank precast; flat roof |

Coverage: N face 1 view-only (1983); W face 1 view-only (1983, oblique) + aerial lean; roof aerial;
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
| Storeys | 3 x 3.6 m, roof 10.8, parapet 0.6 (top 11.4) | count [seen] 1983, [plan]; height [inferred] from the Esri W-wall lean 3.0-3.5 m -> 9-10.6 m at 0.33 m/m (ENE's ratio). Lower than ENE's 12.3 m guess; ENE is not seen above END in the aerial shadows |
| N fins | 9 fins 0.24 x 0.35 m, full height | [plan] serrations, [seen] 1983 piers; the V bays are omitted |
| Plinth | concrete base z -1.5..0 on all faces | [inferred]: the ground falls to the north (City 3D data); B1 windows not seen |
| Elevator machine room | x -10.6..-6.2, y -2.1..1.4, 2.5 m high | position [seen] aerial over the plan lift core; height [inferred] |
| B1, B2 | below grade, not modelled | [inferred] |

## Materials

| Face | Tile | Mark |
|---|---|---|
| N | precast_punched_25 tinted (0.86, 0.82, 0.75) as ENE, concrete fins, cream_precast parapet band | [seen] 1983 (beige-grey precast, narrow windows) |
| W | cream_precast, blank | [seen] 1983 (a few small windows omitted) |
| S (exposed W part), E | precast_punched_25 as N | [inferred] |
| Roof | roof_membrane, grey_mid cap, concrete parapet inner face; machine room cream_precast | [seen] aerial |

## Cameras / cmps (all view-only, `renders/view_only/`)

- `cmp_vo_top.jpg`: near-vertical render vs Esri. The roof outline matches after the ~3 m east lean.
- `cmp_vo_1983_crop.jpg`: mk.fit_camera on 5 points of the 1983 aerial (NE top (17.33, 14.29, 11.4)
  -> (448.3, 466.7); NW top (-13.35, 14.29, 11.4) -> (581.7, 499.3); NW base (-13.35, 14.29, -1.0)
  -> (581.7, 576.7); SW top (-13.35, -8.5, 11.4) -> (646.7, 480.0); SW base (-13.35, -8.5, 0) ->
  (647.3, 556.7), px at 1140 x 888), rms 6.6 px. Corners line up; the lens/distance pair is weakly
  determined (camera too low), so the roof shows less than in the photo.
