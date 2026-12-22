# ENB reference pack

Engineering Block B, Schulich School of Engineering, University of Calgary: one of the original
1960s precast blocks, east side of the engineering complex. Block C (ENC) abuts its W face and
runs along the W part of its N face (E strip, CNRL entrance); Block A (ENA) abuts its S face
east of x -16.6; Block G (ENG) abuts the S face west of it. Only the E face (to the ICT loop road)
and the E 20 m of the N face (to the plaza) are seen from the ground.

Marks: **[seen]** in a listed photo, **[lidar]** NRCan HRDEM, **[sat]** Esri imagery,
**[plan]** `plans/`, **[inferred]** deduced, not seen.
Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/270493216
(51.0806847, -114.1314659). Heights in build.py and below are above grade on the E and N sides = LiDAR datum (1111.00 m) + 0.15 m;
build() lowers the model by 4.35 so the exported z 0 = floor 01 = 1115.5 m asl, as ENA, ENC, ENG.

## Sources (all view-only, `../refs/view_only/`; credits in `../refs/SOURCES.md`)

| File | Date | Viewpoint | Shows |
|---|---|---|---|
| sv_ne2.png | Jul 2026 (UC Geospatial photo sphere) | plaza NE of the block, camera fitted at (30.8, 36.8, 1.9), heading 226, vfov 47.5, rms 2.8 px | E face (stucco, 4 windows, doors) and N face (precast, pilasters), cream NE corner pilaster, F04 set back above, ENC's glass entrance in front of the W part |
| sv_c250.png, sv_c310.png, sv_h200.png | Jul 2026, same series | walkway E of the block | E face close up: tan stucco/EIFS with joints at storey lines, 4 windows, two louvres, double and single doors, concrete plinth |
| vo_esri_top.jpg | Esri World Imagery (date unknown) | 100 m square, top | Roof layout: F04, penthouse units, ducts on the E-half roof, white membrane |
| lidar.* | NRCan HRDEM 2020 | 1 m DSM - DTM | all heights |

The old pack's ref1 (KartaView 2016, grey metal panels with green glass slots) does **not** show
ENB: the 2026 sphere stands on the walkway E of ENB and sees a stucco E face; the grey-panel
building is the block S of it (ENA's north part), with ENB's stucco face as the "cream wall"
beyond its N end. The 2016 UCalgary photo the old pack used for the N face is not needed.

## Massing

| Item | Value | Mark |
|---|---|---|
| Footprint | OSM ring squared off: x -23.35..15.25, y -11.25..12.12 (5 cm inside ENC's E wall and ENA's N wall) | OSM; plan IoU 0.90 |
| E half (F01-F03) | roof 17.6, parapet top 18.3 | [lidar 17.8 / 18.2-18.4]; 3 storeys of ~5.8 m [plan count] |
| F04 | x -23.35..-4.2, y -11.25..6.8; roof 23.2, parapet top 24.1 | [lidar]; plan says E edge -5.2, N edge 6.05 (LiDAR edges used) |
| Plant penthouse | x -23.35..-12.63, y -13.43..0.92, top 30.35 (26.0 above F01, = ENC's part), roof 29.95; one box with ENC's part W of XW; S strip over ENG's roof | [lidar shoulders, merged EN DSM]; not in the plans |
| Penthouse unit | 4 x 4 m at (-18, -6), top 31.75 | [lidar 31.8, sat] |
| E-half roof plant | duct along F04's N wall (top 19.6), ducts 1 m high, air handler at (9.75, -2) top 19.4, stack at (10, 0.5) top 21.6 | [lidar] heights and positions, [sat] layout, sizes approximate |
| B1, B2 | below grade, not modelled | [plan] |

## Facades

| Face | Description | Mark |
|---|---|---|
| E (23.4 m) | Grey-tan stucco, near blank: 4 windows 0.9 x 2.05 m at u 12.95-18.7, z 10-12.05; two louvres at z 7-7.9; Schulich School of Engineering name and gear high at the N end (u 15.8-22.2, z 14.5-17.5), modelled [seen sv, Jul 2026]; hairline joints at z 6.5 and 12.7; paler strip 0.9 m wide at the S end; board-marked plinth 1.3 m; dark roof flashing; single and double door | [seen sv_N_225, sv_E_double, sv_NE_face of ENA, Jul 2026]; Schulich logo left out (signage) |
| NE corner | Plain strip 0.25 m wide that closes the folded N face, same tone as the E wall | [seen ENC sv_E_LT_S, Jul 2026] |
| N (38.6 m) | Board-marked base with small windows 0.92 x 1.1 m every 6.3 m, folded smooth ledge at z 3.4-3.75, then three rows of brown-tan aggregate panels (z 4.55-8.05, 8.87-12.25, 13.05-16.4) that fold out in a flat V (0.12 to 0.52 m); bays of 3.145 m, the middle row shifted by half a bay. Smooth fins 0.32 m wide, one row high, down over the ledge as brackets (to z 2.68) and up over the roof edge as teeth. Windows 1.0 or 0.62 m wide, about 2.5 m high. From the NE corner, top row: wide + narrow, blank, narrow, blank, wide, blank; middle row: one narrow in the W half of every bay; low row: wide, blank, narrow, blank, wide, blank | first 6 bays [seen sv_N_225, ENC sv_E_LT_S, sv_entE, Jul 2026], read through a camera fitted to sv_N_225 (rms 1.5 px); W of them the pattern repeats [inferred] |
| F04 | Light ribbed metal, a row of small windows under the parapet (z 21.4-22.4) on the N and E faces | [seen sv] N face top band; E face [inferred] |
| Penthouse | Louvred metal | [inferred] |
| S, W | Party walls: plain precast, exposed only above ENA / ENC roofs | [inferred] |
| Roofs | White membrane | [sat] |

## Known gaps

- Windows on the W half of the N face (behind ENC's glass entrance) repeat the E half.
- E-face window heights come from one oblique view (two views disagree by ~1 m).
- Roof plant positions are approximate (LiDAR cells 1 m, Esri roofs lean ~0.36 m E per m).
- LiDAR is 2020; the 2026 photos show no change in massing.

## Entrances

OSM nodes within 30 m (data/osm_paths.json): (15.3, 1.4) entrance=yes, access=permissive (E face, ~3 m N of the
double door); (-1.7, 21.3) entrance=yes is ENC's E entrance (same node as ENC (20.2, 0.8)), not ENB.
Emergency nodes (39, -44), (24, -33), (37, -44) are far S/E, not ENB.

| Entrance (camera `ent_E`) | Position | Look | Mark |
|---|---|---|---|
| E single door, u 4.15..5.45 (y -7.1..-5.8) | [seen sv_c250/c310] | 1 leaf 0.95 m, solid louvre-grey door, head 2.3, 0.12 m recess, no steps | position [seen]; leaf [seen sv_E_doors_zoom 2026-05], frame grey [seen] |
| E double door, u 7.3..9.5 (y -3.9..-1.7), no canopy, 2 vision panels | [seen]; OSM node 2 m-ish off | 2 leaves 0.95 m, solid grey, one 0.25 m square vision panel each, head 2.5 | [seen sv_E_doors_zoom 2026-05]: leaves, panels, no canopy; exact u [inferred] |
| N face | none modelled | N face is blank at grade (windows only) | [seen sv_ne2] |

## Photo pass 2026-12 (sv_E_doors_zoom, sv_N_225/270, sv_E_doors)

[seen sv 2026-05]: E single door (plain grey leaf), E double door (2 solid grey leaves, small square vision panel each, no canopy, no steps), blank stucco N of the double door (OSM node (15.3, 1.4) not matched by a door), E-face stucco grey-tan, N face aggregate + cream NE pilaster.
Still [inferred]: exact door u positions; door frame/leaf colour value; panel size (0.25 m); S, W faces and roof detail (party walls / not shot); view `vo_E_doors` heading 286 is fitted (URL heading 322 does not frame the doors, pano position approximate).

## Facade pass, 2026-12-21

N face rebuilt with the folded, shifted panels, bold fins, brackets, teeth and two window widths (was flat with a
slot in every bay); base in board-marked concrete; E face grey-tan (was yellow), windows and louvres moved to
where sv_N_225 has them; the cream corner pillar is gone. Not changed: massing, roofs, doors. The fitted camera puts
the E doors about 1.5 m further N than the model (single at u 5.8-7, double at u 8.9-10.9): not moved, one oblique view only.
