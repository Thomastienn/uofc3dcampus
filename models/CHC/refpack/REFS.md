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
- White penthouse over the SW half, 5.6 m tall, 1.2 m behind the SE face, along 0.6-16 m from the
  S corner, 6 m deep, louvre on its SE face, guard rail in front [seen ref1, hero; position from
  ref1 fit and Esri].
- B1 not exposed on the SE face [seen]. Ground of the complex falls 1.9 m (City data); B1 may be
  partly exposed on the NE or NW sides [inferred, not modelled]. NE grade is +0.7 m [lidar]; the
  model keeps z 0 everywhere, so the E entrance has a 2-step landing [inferred].
- City 3D struct 1557113 covers the whole complex (rooftop = CHD tower), so it gives no CHC height.

## Entrances

No OSM ring for the block, so osm_doors.py cannot run; positions from data/osm_paths.json computed
against this model's walls. Node ids unavailable (Overpass blocked).

| Door | OSM position (x, y), tags | Model | Status |
|---|---|---|---|
| Main, glazed "Craigie Hall" entrance, E corner recess wall (21.55,-4.49)-(25.67,-2.29), u 2.1 of 4.67 | (23.1, -3.0) entrance=yes, door=hinged, level 0 | 3 units (3 x 0.98 m leaves), 0.3 m recess, silver frames, 4-light transom, no canopy, steps or landing (level forecourt), opener post W of the doors, dark perforated screen above to the roof (MECH, dark tint); E wall (B-N): brown stone pier, green-grey louvre, plain pale wall | position, door count, recess, no canopy/steps, transom, screen, pier, louvre [seen sv_main_B_close, sv_main_A_close, sv_main_C, May-Jun 2026]; leaves per unit (1 vs 2) [inferred]; screen perforation not modelled |
| Wing NE wall, u 4.7 | (13.1, 14.4) hinged, level 0 | 1 plain grey leaf, flush (0.05 m), no canopy, blank wall | [seen sv_wing_ne_D240 Sep 2026] (distant, roughly) |
| Wing E facet (16.48,12.8)-(17.31,11.35) | (15.7, 13.9) door=double, level 1 | 1 leaf in the 1.7 m facet (a double did not fit) | [OSM] snapped 1.3 m; [inferred], not visible in any photo |
| not modelled | (-11.4,-22.8), (-18.9,-9.3) | on the CHD side of the party wall | CHD |

Eye-level refs: Street View (UC Geospatial, May-Sep 2026), see `refs/view_only/SHOTS.md`. Views
`sv_main_B_close`, `sv_main_A_close`, `sv_main_C` (MK_CAMS=...) render to `renders/view_only/`; cmp
`renders/view_only/cmp_*.jpg` (not committed). Cameras `ent_ne`, `ent_wing1`, `ent_wing2`;
before/after `renders/cmp_ent_main_before_after.jpg`. Not modelled: wayfinding pylon, bins, bollards,
black-railed ramp E of the entrance (model ground is flat) [seen].

## Faces

| Face | Content | Status |
|---|---|---|
| SE (long, to University Way) | pale cream piers 1.6 m wide, 0.3 m proud, 3.05 m bay, darker beige aggregate panels, one white 1.1 x 1.2 m window (sill 0.9 m) per bay per storey, piers to the coping | [seen sv_se_face_S, sv_main_A_close May 2026, ref1]; bay [plan] |
| NE end (to MFH) | entrance block with stone pier and louvre, then plain pale wall to u 9.9, punched precast beyond | [seen sv_main_C] up to u 9.9; rest [inferred] |
| NW of bar above the wing, F03 setback wall | punched precast | [inferred] |
| Theatre wing NE | windowless grey-beige precast | [seen sv_wing_ne_D240] |
| Theatre wing NW / SW | windowless grey-beige precast | [inferred] (room 119 "no windows") |
| SW (party wall with CHD) | plain precast | [inferred] |
| Roofs | gravel, white penthouse with membrane top | [seen Esri] |

## Materials (archkit library; was the old trim sheet)

`cf_precast_cream` tinted beige (0.80, 0.77, 0.72) for walls, a darker tint for the piers [colour
inferred from ref1, hero], `cf_glass_blue` windows, `cf_glass_clear` + `cf_mullion_silver` entrance
storefront, `cf_concrete_grey` coping, sills, canopy, landing, `cf_roof_gravel` roofs,
`cf_metal_white` penthouse, `cf_rooftop_mech` louvre, guard rail, wing doors and 3 rooftop units on
the wing roof (Esri shows HVAC there; count and place [inferred]). Lo merges grey, silver, clear,
mech onto cream, glass_blue, gravel; metal_white onto cream. No aggregate texture: piers are
tinted precast.

## Known gaps

No photo of the wing, NE or SW faces: windowless wing walls and 1.2 x 2.3 m windows on the same
3.05 m rhythm elsewhere are [inferred]. No view-only photo was available in this pass
(refs/view_only/ absent in worktrees): refs/SOURCES.md lists them for retrieval.

Still [inferred]: SE-face service door ~15 m SW of the main entrance (dark recess in sv_se_face_S, unconfirmed,
not modelled); wing level-1 door; NW face, SW end, NE side of bar beyond u 9.9; 1 vs 2 leaves per main door unit;
window rhythm and 1.1 x 1.2 m size on non-SE faces. Colours are tints on the library textures
(piers 0.84/0.82/0.77, panels x0.78, wing x0.82); the texture reads yellower than the photos.
