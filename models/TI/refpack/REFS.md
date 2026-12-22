# TI reference pack

Taylor Institute for Teaching and Learning, University of Calgary (opened April 2016) on the
former Nickle Arts Museum site. Design architect Diamond Schmitt Architects, architect of record
Gibbs Gage. Two storeys, about 4 000 m2. No renovation found since 2016; the June 2026 UC
Geospatial photo spheres show the same building as the 2016-2019 photos.

Marks: **[seen]** = visible in a listed photo or Street View pano (date given). **[plan]** = read
from `plans/`. **[lidar]** = NRCan HRDEM 1 m LiDAR (2020). **[sat]** = Esri World Imagery.
**[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/539325876
(51.0790203, -114.1312733). z = 0 = ground floor = LiDAR datum + 0.4 m (1113.01 m asl, NE ground);
the SW plaza is 0.2-0.4 m lower, the street west of it ~0.9 m lower [lidar]. `build.py` also uses
(u, n): u along the spine at 31 deg north of east (grows ENE), n across it (grows NNW).

## Sources

| Ref | Date | View | Use |
|---|---|---|---|
| ref1_east.jpg (Commons, CC BY-SA) | ~2016 | NE end, dusk | fitted camera, rms 2.7 px |
| ref2_sw.jpg, ref3_sw_near.jpg (KartaView, CC BY-SA) | 2017-03-18 | SW end from the street | fitted camera (ref2), rms 3.1 px |
| view_only/sv/sv_sw_2024.png (Google Street View) | Jun 2024 | SW end from Collegiate Blvd | sv_cam, matches within ~10 px |
| view_only/sv/sv_n_2026.png (UC Geospatial sphere) | Jun 2026 | NW face, frontal | window rhythm, panel shades |
| view_only/sv/sv_w_2026.png (UC Geospatial sphere) | Jun 2026 | NW wing fins, NW block SW face | fins, glass behind them |
| view_only/sv/sv_se_2026.png (UC Geospatial sphere) | Jun 2026 | SE face, behind trees | upper storey panels and slot windows |
| view_only/sv/sv_ne_entry_2019.png (Choose UCalgary sphere) | Jul 2019 | NE entrance, NW block NE face | light accent bars, narrow windows, wood jamb |
| view_only/sv_NE*, sv_SW*, sv_SE*, sv_NW* (UC Geospatial spheres, refs/view_only/SHOTS.md) | May-Jul 2026 | entrances A, B, SE steps, NW face | entrances below |
| view_only/lidar.* | 2020 | roofs | every roof height |
| view_only/vo_esri_z20.png | current Esri | roof | roof layout, skylight, penthouse |
| view_only/sv_NW.png, sv_NE.png, sv_SW*.png, sv_SE.png | May-Jun 2026 | all sides, see SHOTS.md | facade tables, rectified |
| view_only/sv_W.png, sv_WN.png | May 2026 | NW block SW end, wing, fins | facade tables, fins |
| view_only/sv_SEmid.png | Jun 2026 | SE block SE face, partly behind trees | SE faces, second service door |
| City aerial (local/remodel/aerial_2026/TI.jpg, 0.094 m/px) | Sep 2026 | roofs | roof colour, dark strips, raised middle outline |

Street View worked through agent-browser only in headed mode (headless rendered black).
The view_only/sv/ files listed above no longer exist. ref1 (2016) and ref2 (2017) show the same panels, course for course, as
the 2026 panos, so they still count where a 2026 tree hides the wall.

## Massing

| Item | Value | Mark |
|---|---|---|
| Footprint | F02 plan outline in (u, n); plan/OSM IoU 0.878 | [plan] |
| Glass box | u -27.9..40.7, n 7.6..17.6, soffit 5.2, roof 14.3, coping 14.6 | [plan] [lidar 14.7 - 0.4], soffit [seen ref1/ref2 fits] |
| NW block | u -11.2..24.0, n 17.65..36.2, SW wing u -20.8..-11.2 to n 24.9; roof 11.1, parapet 11.5 | [plan] [lidar 11.5] |
| SE block SW strip | u -11..-3.3, roof 10.3, parapet 10.7; 1.7 m notch in the SW face | [lidar 10.7] [plan] |
| SE block raised middle | u -3.4..16.5, n -21.2..2.4, roof 13.1, parapet 13.5; juts 0.9 m out of the SE face | [lidar 13.5] [plan]; the NW end at n 2.4 [aerial 2026] [seen ref2] |
| SE block NE strip | u 16.4..30.3, plus n 2.4..7.55 between the raised middle and the box; roof 11.1, parapet 11.5 | [lidar 11.5] [aerial 2026] |
| Raised middle above the low roofs | grey panels between pale joints, no windows | [seen ref2]; NE and NW sides [inferred] |
| Dark roof strips | flat, ~0.9 m wide, one on the raised middle, one on each low roof, one on the box, joined north of the raised middle, a pad round the penthouse | [aerial 2026]; walkway pads [inferred] |
| Weathered roof rolls | light and dark strips 0.9-1.15 m wide along u, four tones, `ROLLS` in build.py; read off the aerial rectified per roof, tone per metre; lo has one mean tone per roof | [seen aerial Sep 2026]; NE strip's rolls at u < 19 are in shadow [inferred]; every other roll 5 % darker so that they read one by one [inferred] |
| Penthouse | u 17.4..20.7, n 17.9..21.5, top 12.9 | [aerial 2026] [lidar 12.4-13.0] |
| Spine ground storey | storefront at u -19.1 (head 3.35, at the soffit) and u 27.8 (header 3.0, glazed screen above) | [plan F01] [seen ref1, ref2, sv_sw] |
| SW soffit | flat and pale to u -25.4, then timber sweeping down (steep, then flat) to z 2.5 at the SE block; 3.35 at the storefront; timber sides | [seen sv_SWdoor, sv_SWdoor_z2 2026, ref2]; low point +-0.4 m |
| NE cantilever | open below: pale rim, white mullions inside, glazed screen above the doors | [seen sv_NE 2026, ref1] |

## Faces

- **Cladding**: vertical strips on a 1.55 m grid, a proud dark bar at every joint, 0.4 m lap courses: charcoal, some
  brown and mid grey, a few pale (single or double height) [seen all]. `FACES` in build.py lists every window and pale
  course per strip, read off photos rectified to the wall plane (+-0.2 m) [seen]. Brown and mid-grey courses: random [inferred].
- **Windows**: one strip wide. Lower 0.65-4.6 (transom 3.2), pale infill panel to 6.05; upper 6.15-9.6, pale infill panel
  to the coping [seen ref1, sv_NW, sv_NE].
- **NW face**: 11 upper, 9 lower windows [seen sv_NW]; strips 8, 9, 11 below z 5 are behind a tree, drawn solid.
- **NE faces**: SE block [ref1, sv_NE; the lower part of its 4 leftmost strips is behind a tree], NW block [sv_NE].
- **SW faces**: SE block solid but for two window columns [ref2 2017; in 2026 a tree hides them, the courses around them are
  unchanged]; loading bay with a flush grey roll door, pier with pale courses wrapping its corner [sv_SW 2026];
  NW block end: 4 upper windows, no lower [sv_W 2026]; wing: dark glass behind 7 fins 0.55 m deep that rise 0.5 m
  past the coping [sv_W 2026, ref2]; wing NW face solid [sv_WN 2026].
- **SE faces**: low glass strip at the ground of the raised middle, one upper window at its E end, second service door
  and one lower window in the NE strip [sv_SEmid 2026]. Pale courses of the raised middle [inferred], trees hide them.
- **Glass box**: pale green-grey, thin silver mullions ~1.65 m, transoms 8.4, 10.45, 11.15 [seen ref1, ref2, sv_SWdoor].

The 2026-12-21 audit took the NW block's NE face, seen at a grazing angle in sv_NW and sv_NWface, for its SW end with
"dense fins". The camera fit (pano 68 m N of the origin) and sv_W show it is the NE face; the fins are on the wing.

## Known gaps

- Grade: the ground is flat at z 0; the SW plaza and street are lower (ref2 camera lifted 1 m).
- The timber soffit's side is a sheet, without the panel joints and light slots of sv_SWdoor_z2.
- No small roof drains, vents or stains; the louvre vent high on the SE block's pier is left out.

## Entrances (2026-12 pass)

OSM nodes: A (18.7, 26.2) main, double, level 0 (NE spine end); B (-24.9, 1.3) main, hinged,
434 Collegiate Blvd NW (SW spine end); C (35.9, -33.7) is 27 m off the footprint, not TI, not modelled.

| Item | Model | Mark |
|---|---|---|
| A: NE spine end, n ~12.8; double leaf (gold-brown frame), sidelights, header at 3.0, glazed screen leaning out up into the open box, between two timber cheeks, rust-brown at the front, orange-brown on the broad sides; level concrete, no steps/ramp/canopy | `ak.entrance` doors=2, recess 1.0, head 2.4, top 3.0; cheeks 0.45 m wide, lean 1 m to z 5.2 | [seen sv_NE, sv_NEdoor_z 2026-05, sv_NW 2026-06, ref1] |
| A: exact leaf width, sidelight pane count, post lean angle | 0.95 m leaves, 3.6 m opening | [inferred] |
| B: SW spine end under the sloped wood soffit, door pair, level | `ak.entrance` doors=2, head 2.4, top 3.35, n 13.9 (OSM B) | [seen sv SW 2026-06] |
| B: 2 leaves vs OSM hinged | 2 leaves | [inferred], photos not conclusive |
| NW block NE face: narrow plain grey single door ~10 m from A's axis | opaque panel leaf 0.9 m, u 24 n 22.9 (4th strip) | [seen sv_NE 2026-05, rectified] |
| SE block SW strip, SE face: flush grey panel leaf, 3 concrete steps to a landing, no rail | steps z 0 to 0.5, leaf u -8.1 (2nd strip) | [seen sv_SE, sv_SEdoor_z 2026-05]; "working door" [inferred] |
| SE block NE strip, SE face: wide flush grey door under a small lamp, low landing and path | 2 opaque leaves, u 19.1, level | [seen sv_SEmid 2026-06]; leaf count [inferred] |
| Blank grey leaf on the SE block SW face (sv_SW) | the loading bay's roll door, flat, not an entrance | [seen sv_SW 2026-06] |
| Roof details, door hardware | none | [inferred] |

Cameras: `sv_nedoor` (pano 51.0793784,-114.1307858, 239h, 30y) and `sv_swdoor` (pano 51.0788458,-114.131603,
345h, 30y) render to renders/view_only/ and were compared with sv_NEdoor_z / sv_SWdoor_z2.
