# ENE reference pack

Engineering Block E, Schulich School of Engineering, University of Calgary. Opened 1964, the first
block of the engineering complex; precast concrete with vertical piers. West wing of the complex:
END (Block D) abuts its north end, ENG (Block G, 2016) stands against its east side, ENF (Block F)
abuts its south end. The 2-storey glass link from ENG lands on the north edge of the south part
(x 8.9..15.7, y -14.8) and is modelled on ENG's side.

Marks: **[seen]** in a listed photo (ref = committable, vo = view-only), **[plan]** from plans
(none usable here), **[inferred]** deduced, not seen.
Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/270493221
(51.0800603, -114.1325642). z 0 = floor 1.

## Photos

| File | Licence | Viewpoint | Shows |
|---|---|---|---|
| ../refs/ref1_kv_sw.jpg | CC BY-SA 4.0 | W parking lot, ~85 m | W face of the south part and sawtooth wing (3 window rows between piers, behind trees), upper box; at right ENF's W end (cream wall, round Schulich logo, loading door), at left ENG's yellow top |
| vo_esri_top.jpg | view only | Esri World Imagery, EPSG:3857 export, 10 px/m; roofs lean E ~0.25 m/m and S ~0.08 m/m (ENF's 14.0 m W wall shows 3.5 m) | footprint, roof step at y -14.9, W-wall leans, upper box, rooftop units |
| kv_552537_16/18/19.jpg | view only (CC BY-SA, not kept) | W parking lot | frame 19 shows the logo wall's SW corner with open lawn S of it: that wall is ENF's W end, not ENE |
| ../../ENF/refs/ref1_kv_se.jpg | CC BY-SA 4.0 (ENF's) | road SE | ENE hidden behind ENF (its upper box sits behind ENF's P1 box); the logo E wall is ENF's |
| vo_uc_schulich_2026.jpg, vo_dsai_*.jpg | view only | SE ground; DSAI elevations/sections | ENF E end, ENE E face of the south part (3 window rows), ENG |

The first pass read the cream logo wall in ref1 and vo_uc as ENE's "south block". A context render
with the neighbour glbs (renders/view_only/ctx_*.png) and KartaView frame 19 show it is ENF's end
wall in both views (W and E), so it gave no ENE height.

Coverage: W face 1 committable + aerial; E face of the south part view-only; sawtooth W faces and
roof: aerial only; N face abuts END, S face abuts ENF (above 14.0 only the upper box is exposed).

## Plans

`python3 -I models/_tools/extract_plans.py ENE`: the floors (B1, 1, 2, 3) are absent from
`data/layout.json` and the ENE.json pages hold no plan geometry, so the OSM ring is the footprint.
The Esri image matches it. Nodes shared with ENG (link and E edge) are moved 8-12 cm into ENE.

## Massing (z 0 = F01, as ENA-ENG)

| Item | Value | Mark |
|---|---|---|
| Footprint | OSM ring, split at y -14.9 (Esri roof step; the ENG link lands on it) | [seen] aerial |
| North wing (y > -14.9, sawtooth W face) | 3 window rows, roof 9.7, parapet top 10.3 (was 12.0 / 12.6) | 3 rows [seen] ref1; roof [lidar] NRCan HRDEM 2020 DSM 1125.24 m asl, flat (+-0.1) over 797 m2, 3.6 m under END's and the south part's roofs (1128.8); z 0 = 1115.5 m asl (viewer base). The south part and the upper box follow the same DSM (rows below) |
| South part (y -14.9..-58.8) | 3 window rows over z 0, roof 13.3, parapet top 13.9 (was 13.8 / 14.4 from the Esri lean) | [lidar] DSM 1128.84 m asl, flat over 441 m2 (= END's roof) |
| Upper box | x -3.7..16.1, y -39.4..S wall, top 19.1 (was 19.6 from the Esri lean) | [seen] Esri roof (lean-corrected); top [lidar] DSM 1134.64 m asl over 228 m2. Probably the lecture theatres [inferred]. ENF's P1 east box (19.4) stands right S of it |
| Rooftop units | 6 x 2.5 x 1.5 m on the south part, N of the box | [seen] aerial; size [inferred] |
| Walls below z 0 | every wall runs down to its lowest grade 1.5 m outside [lidar DTM]: W lot -5.5 and N-wing E court -4.5 as one B1 window row; elsewhere a plain plinth (S -5.0, NW end -2.9, W lane -2.1, E lane -1.8) | grade [lidar]; B1 windows on the W lot side [seen] ref1, elsewhere [inferred] |

## Materials (archkit, shared PBR library)

| Face | Material | Mark |
|---|---|---|
| North wing, south part | `cf_precast_cream` tinted (0.86, 0.82, 0.75), windows `cf_glass_dark` recessed 0.2 m with `cf_concrete_grey` sills, piers 0.5 x 0.15 m between windows in a lighter tint (3 rows, 1.8 m wide every 3 m) | rows/piers [seen] ref1 (W face, sawtooth wing); E face of the south part [seen] vo; window width/pitch [inferred] |
| Upper box | `cf_precast_cream` tinted (0.88, 0.83, 0.76), blank | [inferred] (seen only from above) |
| Roofs | `cf_roof_grey`, `cf_trim_dark` coping, 0.6 m parapet | [seen] aerial; colours [inferred] |
| Rooftop unit | `cf_rooftop_mech`, 6 x 2.5 x 1.5 m | [seen] aerial; size [inferred] |
| Entrances | `cf_mullion_silver` frames, `cf_glass_clear` (service: `cf_trim_dark` panels) | [inferred] |

lo tier merges coping onto roof, mullion/clear glass onto dark glass, rooftop unit and sills onto precast.

## Entrances (ak.entrance; OSM nodes via models/_tools/osm_doors.py, ids not kept in data/osm_paths.json)

| Door | OSM tags | Model | Mark |
|---|---|---|---|
| main (-5.9, 3.1) | entrance=yes, wheelchair=yes, access=permissive | single leaf in the 1.38 m edge of the sawtooth notch on the W face, floor at W lane grade -2.1 (below z 0: B1 level) | position [seen] OSM; look [inferred] |
| north (-5.8, 37.0) | entrance=yes | single leaf in the 1.0 m notch edge, grade -2.9 | position [seen] OSM; look [inferred] |
| service (-7.5, -53.2) | entrance=service | double door, opaque dark panels, S part W face on the W lot, floor -5.48 | position [seen] OSM; look [inferred]. ref1 shows a door with steps near the middle of the W face, not matched to an OSM node |

Rejected nodes: (15.7, -11.6) level 1 = ENG link; (15.5, -1.0) level 0 = ENG side; (-19, 47) and
the staircase / service nodes at y < -68 are in the yard, off the footprint. Eye-level cameras:
`ent_main`, `ent_north`, `ent_service` (rendered with the ground plane lowered to -6).
No eye-level photo of the doors was found (the view-only refs listed above were not available in
this remodel). No canopies, steps or ramps modelled: unseen.

## Known gaps

Window width/pitch, glass colour, entrance looks, box facades, rooftop-unit sizes are [inferred].
Old modelkit build: git history of models/ENE/build.py.

## Neighbour checks

Shapely on the glbs in the ENE frame (work/check.py, not committed): gap to END 0.076 m, ENF
0.070 m, ENG 0.053 m, CCIT 12.6 m; no footprint overlap; no coplanar overlapping triangles. ENE's N
parapet top (10.3, LiDAR) sits under END's, with the walls 7.6 cm apart.

## ref1 camera

Set by hand (no fit): loc (-91.0, -43.0, 1.6), target (8.03, -56.92, 19.95), 40 mm, matched on the
context render (ENF's W end at the right edge, ENE's W face behind the trees). The first pass's fit
(rms 12.6 px) had matched ENF's wall to ENE's south-west corner.
