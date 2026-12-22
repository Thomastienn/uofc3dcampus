# CHC (Craigie Hall Block C) reference pack

[seen] = in a photo, [plan] = read from the UCalgary plans, [inferred] = deduced, not seen.
Photos and URLs: `refs/SOURCES.md`. Plan plots: `plans/*.png`, `plans/outlines.json`.

## Frame and footprint

- No OSM ring for the block. Origin = vertex-mean centroid of the CHC plan outlines,
  `centroid_latlon` [51.076699, -114.129131] (from `extract_plans.py`).
- Footprint = plan outlines placed by `data/layout.json` (F01 1278 m2, F02 685 m2, F03 572 m2,
  B1 692 m2). Cross-check: 1269 m2 of F01 (99.3 %) lies inside OSM way/4973053 "Craigie Hall",
  and the CHC walls run on the OSM edges (SE, NE, NW). No plan offset needed.
- Bar (F01-F02): F02 outline, 35.3 m x 17.3 m, long axis 29.7 deg (SW-NE). The F01 SE wall is
  drawn with a saw-tooth of piers; the F02 straight line is the window plane.
- F03: SE part of the bar. A 3.3 m strip along the NW wall stays at the F02 roof; F03 is full
  width at the NE end (stair) and at the SW end [plan F03, Esri strip].
- Lecture-theatre wing (F01 only, rooms 105/110/118/119, tiered, windowless): NW of the bar
  [plan F01].

## Boundaries

- **CHD** abuts the whole SW wall. CHD's F01-F03 walls lie 0.15-0.23 m outside CHC's plan
  line; the CHC SW wall (bar and wing) is moved a further 0.05 m inward. That wall is a plain
  party wall in the model [inferred].
- **CHD upper floors over CHC**: CHD F04-F06 and P1 plans include an L-shaped piece inside the
  CHC footprint at its W corner, in CHC model coords about (-9.0,-21.8) (-12.1,-16.5)
  (-9.1,-14.9) (-13.6,-7.0) (-16.8,-8.8). The CHC model has its F03 roof (z 13.0) and
  coping (13.4) there; the CHD agent should start that piece above z 13.45 or make it a solid
  prism down to the CHC roof without a bottom face.
- **Glazed stair column** at the CHC/CHD junction on the SE side [seen ref1, hero]: left to CHD
  (it rises to the CHD tower top). Not modelled in CHC.
- **MFH pedway** (level 02): modelled in full by MFH (`PED` in models/MFH/build.py); its CHC end
  lies inside the CHC F01 outline (about 40 m2 overlap, hidden). CHC models no pedway part.
- CHE, CHF, CHG are 27-50 m away; no contact.

## Heights

- Original build (old modelkit script, in git history): Z 0 / 4.35 / 8.7 / 13.0, coping band 0.4 m
  (13.4 m from the ref1 camera fit: 10 points, rms 1.4 px, camera height 1.6 m), penthouse 5.0 m,
  wing roof 4.35 + 0.6 parapet (z 0 taken as 1108.7 m asl there) [seen/fit].
- Remodel [lidar] (NRCan HRDEM 2020, `lidar_heights.py CHC`, datum 1107.93 m asl = SE grade +0.0):
  roof levels 13.9 m (228 m2, main roof incl. coping), 8.7 m (73 m2, NW F02 strip), 5.1 m (317 m2,
  wing), 19.1 m (48 m2, penthouse); 30.9 m = CHD tower. Ground by side: N +0.1, NE +0.7, E +0.5,
  SE 0.0, S +0.3, SW +0.9, W +0.6, NW +0.5. Model: main roof 13.5 + 0.4 coping = 13.9, strip
  roof 8.8 (parapet to 9.2; lidar 8.7 is within 0.5 m), wing roof 4.5 + 0.6 = 5.1, penthouse
  top 19.1. Storey split 4.4 / 4.4 / 4.7 to the roof [inferred; 3 storeys seen].
  Lidar is 0.5 m above the old photo fit (13.4): lidar used.
- Penthouse: see Faces, "Bar roof".
- B1 not exposed on the SE face [seen]. Ground of the complex falls 1.9 m (City data); B1 may be
  partly exposed on the NE or NW sides [inferred, not modelled]. NE grade is +0.7 m [lidar]; the
  model keeps z 0 everywhere, so the E entrance has a 2-step landing [inferred].
- City 3D struct 1557113 covers the whole complex (rooftop = CHD tower), so it gives no CHC height.

## Entrances

No OSM ring for the block, so osm_doors.py cannot run; positions from data/osm_paths.json computed
against this model's walls. Node ids unavailable (Overpass blocked).

| Door | OSM position (x, y), tags | Model | Status |
|---|---|---|---|
| Main, glazed "Craigie Hall" entrance, E corner recess wall (21.55,-4.49)-(25.67,-2.29), u 2.1 of 4.67 | (23.1, -3.0) entrance=yes, door=hinged, level 0 | 3 units (3 x 0.98 m leaves), 0.3 m recess, silver frames, 4-light transom, no canopy, steps or landing (level forecourt), opener post W of the doors, perforated screen above to the roof; fieldstone return wall W of it; NE wall (B-N) blank pale precast | position, door count, recess, no canopy/steps, transom, screen, stone, blank wall [seen sv_main_B_close, sv_main_A_close, sv_main_C, May-Jun 2026]; leaves per unit (1 vs 2) [inferred]; screen perforation not modelled |
| Wing NE wall, u 4.7 | (13.1, 14.4) hinged, level 0 | 1 plain grey leaf, flush (0.05 m), no canopy, blank wall | [seen sv_wing_ne_D240 Sep 2026] (distant, roughly) |
| Wing E facet (16.48,12.8)-(17.31,11.35) | (15.7, 13.9) door=double, level 1 | 1 leaf in the 1.7 m facet (a double did not fit) | [OSM] snapped 1.3 m; [inferred], not visible in any photo |
| not modelled | (-11.4,-22.8), (-18.9,-9.3) | on the CHD side of the party wall | CHD |

Eye-level refs: Street View (UC Geospatial, May-Sep 2026), see `refs/view_only/SHOTS.md`. Views
`sv_main_B_close`, `sv_main_A_close`, `sv_main_C` (MK_CAMS=...) render to `renders/view_only/`; cmp
`renders/view_only/cmp_*.jpg` (not committed). Cameras `ent_ne`, `ent_wing1`, `ent_wing2`;
before/after `renders/cmp_ent_main_before_after.jpg`. Not modelled: wayfinding pylon, bins, bollards,
black-railed ramp E of the entrance (model ground is flat) [seen].

## Faces (remodel of 2026-12-21)

| Face | Content | Status |
|---|---|---|
| SE (long, to University Way) | bay 3.05 m: window field, cream rib 0.32 m, windowless aggregate field with a ledge per storey, rib. White sash 1.2 x 1.8 m with one horizontal meeting rail, sill 1.5 m; coping band; concrete foot from z -0.2 | [seen sv_se_face_S, sv_main_A_close, sv_main_B_close May 2026]; column positions [plan, ref1] |
| Return wall W of the main door | brown fieldstone rubble from the ground to the roof | [seen BR_CHC_MFH/sv_SE Sep 2026] |
| Main entrance wall | grey-green perforated screen over the doors, thin pale frame, dark sign band with white "Craigie Hall" | [seen sv_main_B_close May 2026, BR_CHC_MFH/sv_SE Sep 2026] |
| NE side of the entrance block | one blank pale precast wall, board lines, one joint at F02, no windows, no louvre | [seen BR_CHC_MFH/sv_SE, sv_SE_zoom Sep 2026] |
| N end, NW of bar above the wing, F03 setback wall | same bays as the SE face | [inferred]; plan F03 draws the same saw-tooth |
| Theatre wing NE | windowless grey-beige aggregate | [seen sv_wing_ne_D240 Jun 2026] |
| Theatre wing NW / SW | windowless grey-beige aggregate | [inferred] (room 119 "no windows") |
| SW (party wall with CHD) | plain | [inferred] |
| Bar roof | tall white box (along 3.5-15.5, to 19.1) with two stacked louvres, lower white box behind it (18.1), cream box against CHD (18.95), small unit, rail on the SE parapet, curb between the bar's and the entrance block's roof | [aerial 2026, lidar 2020, CHD/sv_east May 2026] |
| Wing roof | two pale air handlers on steel frames at the NW and NE corners (top 8.8), two hatches | [aerial 2026, lidar 2020]; NE one also sv_wing_ne_D240 |

Changed on 2026-12-21: the 1.6 m wide piers, square windows with a vertical mullion, stone strip and green louvre on the NE
wall and the single penthouse box are gone. The audit's "wider window at the W end" is lens stretch at the edge of
sv_se_face_S (it subtends 1.2 m), so all windows are equal. No sunk well either: lidar reads 13.9 m around the boxes.

## Materials

`cf_stucco` tinted grey-beige (aggregate; `cf_aggregate` is darker than the sunlit photo), `cf_trim_white` tinted cream
(ribs, coping, foot, pale wall, boxes), `cf_glass_clear` (sashes, tinted for the blinds), `cf_sandstone` tinted brown (rubble,
with loose stones in hi), `cf_mullion_silver` (doors), `cf_roof_grey`, `cf_rooftop_mech` (louvres, frames, wing doors).

## Known gaps

No library material has holes, so the screen is a flat mottled grey-green panel. No photo from 2020 or later shows the NW
face of the bar or the wing's NW and SW walls. Still [inferred]: wing level-1 door, 1 vs 2 leaves per main door unit,
height of the small roof unit (16.0). SE-face service door ~15 m SW of the entrance: unconfirmed, not modelled.
