# SH reference pack

Scurfield Hall, University of Calgary (Haskayne School of Business), 215 Haskayne Place NW.
Completed December 1985, opened April 1986. Architects: Cook Culham, Montgomery, Pedersen &
Valentine (UCalgary Facilities page).

Marks: **[seen]** = visible in a listed photo. **[plan]** = read from `plans/`. **[inferred]** =
deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/4973048
(51.0772815, -114.1247729). The building is an OSM rectangle 77.9 x 47.6 m, centre (-1.35, 10.05),
long axis at 29.6 deg from +X (ENE). Local coordinates in `build.py`: u along the long axis,
v across toward NW. Faces: SE and NW (long), NE and SW (short).

## Archkit remodel (build.py, 2026-12)

Heights re-measured with `lidar_heights.py SH` (NRCan HRDEM 2020, view only `refs/view_only/lidar*`).
z = 0 is floor 01 = LiDAR datum + ~2.0 m. Ground by side above datum: N +1.2, NE +1.5, E +4.5,
SE 0.0 (Mathison dig pit), S +0.2, SW +1.0, W +1.5, NW +1.3.

| Item | Value | Tag |
|---|---|---|
| Footprint | OSM way/4973048 (ODbL): 77.9 x 47.6 m rectangle (centre (-1.35, 10.05), 29.6 deg) + annex ring; modelled as rectangle + annex ring from the OSM vertices | OSM |
| Flat roof | 18.1 above floor 01 (LiDAR peak 20.1, 1946 m2; the old model had 16.3 from ref1 px) | [lidar] |
| Parapet | 0.6 m, top 18.7, thin dark cap | [lidar edge cells] [seen sv_annex_right, sv_a2] |
| Window rows | sill-head of floors 01-04: 0.35-2.9, 4.46-7.47, 9.05-12.16, 13.63-16.74 (camera fit, see below); floor 01 sill behind shrubs | [seen sv_main, sv_annex_right, sv_ne, sv_a2] [inferred: floor 01 sill] |
| Skylight | gable v -1.0..12.0 (from the centre toward NW), ridge v 5.5, ridge z 22.3 (LiDAR transect: 20.1 at v -4, 22.3 at v 1, ridge 24.3 above datum at v 5, 21.0 at v 11); 0.4 m curb; panes 1.2 m x 5 rows, light bars on the slopes, glazed end gables with a dark grid of about 1.2 x 1 m | [lidar] [seen aerial_2026, sv_nwA, sv_a2] |
| Columns | round, r 0.65, every 12 m from u 8.9 (long faces), 11.9 / 23.8 / 35.7 (short faces); they show only in the window rows, the bands run past them flush; glass 0.5 m behind the bands | [plan] [seen sv_annex_right, sv_ne, sv_f] |
| Annex | one storey, roof 4.85 above its floor, fascia from 3.4, charcoal panel u 0-12, clear dark glass 12-18.5 with two double doors, frosted grey-green panes 18.5 to the end; SW end slanted as OSM | [seen sv_main, sv_annex_right, fit] |
| Roof | beige gravel (169,162,146), paver strip along the skylight, four walled wells 3.6 x 6.3 m in the corners with red-brown ducts; annex roof light grey | [seen aerial_2026] [inferred: well heights] |

Materials (8): cf_precast_cream, cf_glass_clear, cf_glass_dark, cf_glass_skylight, cf_mullion_black, cf_trim_dark,
cf_concrete_grey, cf_roof_white (tinted to the gravel colour). Cream tinted (0.93, 0.91, 0.87).

### Entrances (OSM nodes by position from `osm_doors.py SH`; node ids not looked up on Overpass)

| Door | Position (model frame) | Look | Cam |
|---|---|---|---|
| Main, annex front u 15.2 | (17.49, -15.35) entrance=yes | two side-by-side full-glass doors, black frames, dark transom band, glazing both sides, charcoal solid panel left, black overhanging fascia, opener post right [seen sv 2026-05 sv_main, sv_annex_right]; two double doors, 4 leaves of ~0.84 m [seen sv_main]; the photo puts their centre ~0.9 m further left than the OSM node, the node is kept | ent_main, view sv_main |
| Annex front u 23.7 | (24.82, -11.02) entrance=yes | REMOVED: right end of the annex is continuous curtain glazing, no door [seen sv 2026-05 sv_annex_right]; the OSM node probably marks the glazing end | none |
| NE end u 32.9 | (27.97, 37.12) entrance=yes | dark glazed box u 30.95-34.85 with 4 leaves and a hipped grey-green metal roof (eave 2.95, top 3.75), level paving, ramp handrail to the left [seen sv 2026-05 sv_ne]; the box stands 1.5 m out [inferred], rail geometry [inferred] | ent_ne, view sv_ne |
| SW end u 15.1 | (-39.6, -1.7) door=double, wheelchair, level 0 | the same dark box with a hipped roof under the level-2 link bridge (separate model BR_EDT_SH), no steps [seen sv 2026-05 sv_sw_corner, sv_a2]; leaf count as NE and depth [inferred] | ent_sw |
| SW end u 6.3 | (-43.9, 6.0) entrance=staircase, level 0 | single dark-framed glass door under a small dark canopy, no steps [seen sv 2026-05 sv_swS] | ent_sw |
| SE exit u 1.7 | (-20.3, -31.8) entrance=exit, 3.2 m off the wall | single glazed service door [node moved onto the wall; no photo: [inferred]] | ent_exit |

Not modelled (no-signage rule): lettering "Scurfield Hall / Haskayne School of Business" on the NE face
(2026 survey, second-storey band, ~0.55 m and 0.34 m letters, grey) and the small red square beside it.
The old build drew them; history keeps the script. The red portal and sign box of ref1-3 are gone (see annex).
Old build.py facts kept above: bands from ref1 (145 px per 3.8 m storey), pilaster 12 m bay, SW face ribbons
only in the 8 m end bays (aerial), skylight on plan holes F03/F04.
`refs/view_only/` was empty in this worktree (view-only files are gitignored); no Street View was re-read.
Camera ref4_aerial fitted on the old corner picks (aerial predates the annex). ref1-3 show the removed portal: no camera.

## Photos

See `../refs/SOURCES.md` for URLs and licences.

| File | Licence | Face / viewpoint | Used for |
|---|---|---|---|
| ref1_thivierr.jpg | CC BY-SA 3.0 | SE face, entrance bay, from ~21 m, ground | Band heights, pilaster size and 12 m bay, portal (camera set by hand) |
| ref2_thivierr.jpg | CC BY-SA 3.0 | SE face, from the approach walk | Storey count (ground + 3) |
| ref3_supadawg.jpg | CC BY-SA 3.0 | SE face entrance, close | Portal detail |
| ref4_aerial_qyd.jpg | CC BY 2.5 | Oblique aerial from the S (~2007) | Massing, roof, skylight, SW face; camera fitted (rms 9.2 px) |
| view_only/vo_uc_hero.jpg | ARR | SE face entrance, solid short end | Short faces are mostly solid precast |
| view_only/vo_uc_011A0561.jpg | ARR | Interior atrium | Glazed gable skylight over the full length |

Coverage: SE face 4 committable + 1 view only. SW face 1 committable (aerial, partly hidden by
trees and the link). Roof 1 committable (aerial). NE face: none. NW face: none.
Searched: Commons (search, Category:Scurfield Hall, Category:University of Calgary and
Buildings of the University of Calgary), UCalgary facilities and news pages, web search.
Flickr search pages gave no usable CC hits; the Flickr API was not used. Openverse skipped.

## Plans (`plans/`)

`python3 -I models/_tools/extract_plans.py SH`. Four floors 01-04 (wayfinding PDFs, 2020).
Plan footprint vs OSM IoU 0.925, centroid offset (0.16, 0.17) m. Floor 02 has a different
scale (mpp 0.194 vs 0.169) and IoU 0.866, but its main block matches the OSM rectangle to
about 0.5 m, so no offset was applied.

| Level | Area m2 | Outline [plan] | z (m) |
|---|---|---|---|
| 01 | 4011 | rectangle plus a 4-6 m ground projection on the SE face (see open question) | 0-4.5 [seen ref1: glazing 0-3.3] |
| 02 | 4056 | rectangle plus the level-2 link to the Education Tower; wall notches every 12 m = pilasters | 4.5-8.3 |
| 03 | 3313 | rectangle with the atrium hole (v 0-11.9) in three parts | 8.3-12.1 |
| 04 | 3130 | as 03, atrium holes reach both short walls | 12.1-15.9, roof 16.3 |

## Per face

**All faces**
- 4 storeys (ground + 3), flat roof at 16.3 m, parapet band to 16.9 m [seen ref1, ref2, ref4].
- Bands: ground glazing 0-3.3, cream precast spandrel 3.3-5.3, glass ribbon 5.3-7.7, spandrel
  7.7-9.1, ribbon 9.1-11.5, spandrel 11.5-12.9, ribbon 12.9-15.3, top band 15.3-16.9 [seen ref1,
  measured at 145 px per 3.8 m storey].
- Precast pilasters 1.3 m wide, 0.6 m proud, full height [seen ref1]; on long faces at
  u = 8.9 + 12k from the S/N corner [plan F02/F03 notches, seen ref1 bay = 12 m].

**SE face (long, entrance)** [seen]
- Main entrance in the bay u 44.9-56.9 from the S corner: storefront doors, black sign box,
  two red portal columns ~2.6 m out with red rails back to the pilasters [seen ref1-3; bay
  position seen in ref4]. Gone by 2026: replaced by the entrance annex (see below).

**NW face (long)** [inferred]: same bands and pilasters as SE, no entrance.

**SW face (short)**: mostly solid precast, ribbon windows only in the 8 m end bays [seen ref4,
partly; vo_uc_hero shows a solid end]. Pilasters at 11.9 m spacing [inferred].
Level-2 link leaves this face near the W end [plan F02, seen ref4].

**NE face (short)** [inferred]: mirror of SW.

**Roof**
- Glazed gable skylight over the atrium, v 0-11.9 (NW of the centre line), full length, ridge
  2.5 m above the roof [plan F03/F04 holes; seen ref4 as a dark strip; seen interior vo_uc_011A0561].
  Ridge height [inferred]. Skylight end gables as metal [inferred].
- White membrane roof [seen ref4]. Small rooftop units not modelled.

**Level-2 link to the Education Tower**: not part of this model; it is `models/BR_EDT_SH`.

## SE entrance annex (modelled, 2026)

OSM (7.8 m trapezoid, u 25.8-56.5) and the F01 plan show a ground-floor projection on the SE
face. Older photos (ref1-4, ~2006-2020) predate it; it came with Mathison Hall (MTH, opened
2023, joined to the SE face at u 4-26). Street View Jun 2026 (view only,
`refs/view_only/vo_sv2026_*.jpg`, render match `renders/view_only/cmp_sv2026_annex.jpg`) [seen]:
one storey, charcoal panel and fascia, double doors, grey curtain glazing, fascia top level with
the first spandrel top (z 5.3); floor at plaza level = floor 01. The 1985 red portal is gone, so
it is no longer modelled. Esri World Imagery shows the flat annex roof on the OSM ring
(`refs/view_only/vo_esri_annex_osm.jpg`).

Ground: the 2020 LiDAR DTM has a 4.8-5.0 m-below-datum pit (2.5 m under floor 01) along the SE
face at u 24-52 and across the MTH site. That was the Mathison Hall dig.

**The SE plaza is at floor 02, not floor 01** [seen sv_main, sv_annex_right Jun 2026, ref2, ref4]: 3 storeys stand above
the plaza there, 4 above the ground at the NE, NW and SW. The camera fit puts the annex doors at z 4.95. Plan F02 has the
lobby and the walk to it, and LiDAR has the E ground at +4.5. `scripts/fetch_terrain.py` (`MTH` pad, "plaza = SH/MTH
floor 01") fills the pit to floor 01 instead, and the route to the main door ends there. So the annex stands at z 0 and
floor 01 is drawn on the SE face, where the real one is underground. When the pad is raised, lift the annex by 4.95.
MTH already has its E plaza 3.8 above z 0.

NE face lettering "Scurfield Hall / Haskayne School of Business" with a small red square (2026 street level
survey, view only; height and position along the face inferred).

## Faces, 2026-12-21 (Street View May 2023 and May/Jun 2026, `refs/view_only/SHOTS.md`)

Positions were measured, not judged by eye: each Street View camera was fitted on the column axes and window rows (least
squares, rms 1.1 px for the SE pair, 2-3 px for sv_ne, sv_nwA and sv_a2, 6 px for sv_f). Those cameras are VIEWS in `build.py`.
This replaces the older per-face notes above where they differ.

- **SE, NW**: ribbons in 3 bands (dark panel, clear strip, dark panel), lights of 3 m, on all floors [seen sv_main, sv_annex_right, sv_nwA].
  E end: 2 lights, solid from u 73.25 [seen sv_annex_right]. N end: solid strip, one 1.4 m window, column, ribbon [seen sv_nwA].
  S and W ends mirror them [inferred; ref4 shows a short ribbon at S].
- **SW**: all-glass bay between the columns at u 11.9 and 23.8, 4 lights x 3 pane rows, on floors 03-04; on floors 01-02 only the part right
  of the skybridge and the entrance box [seen sv_a2 May 2023]. The rest is solid with panel joints, shadow grooves around the
  hidden column at u 35.7 and at the corners, a wall hatch and a service door [seen sv_f Jun 2026; door u within 1 m]. One narrow window
  per floor at u 5-6.4 [seen sv_a2] and u 41.2-42.6 [seen ref4, ~2007].
- **NE**: the same bay between u 23.8 and 35.7 on floors 02-04, louvres at u 17.9-23.2, a floor 01 window u 24.6-30, narrow windows at u 41.2-42.6
  [seen sv_ne] and u 5-6.4 [seen sv_nwA], grooves at u 11.9 and the corners [seen sv_nwA].
- Annex fascia 0.45 m proud [seen sv_main, sv_annex_right].
- Still [inferred]: SE exit door, SE face behind Mathison Hall, S half of NW, depth of the entrance boxes, door leaves at SW.
