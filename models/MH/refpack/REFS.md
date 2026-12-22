# MH reference pack

MacEwan Hall, University of Calgary (424 Collegiate Blvd NW). First phase 1967 (Stevenson Raines
Barret et al.): cream precast block on the same 28.8 deg grid as MacEwan Student Centre (MSC,
`models/MSC`, adjoining on the SW). 2002 expansion (Gibbs Gage Architects, contractor CANA): the
concert hall wing to the east, split-face buff block lobbies in a sawtooth around a dark
standing-seam hall box.

Marks: **[seen]** in a photo or Street View, **[lidar]** NRCan HRDEM 1 m DSM (2020),
**[sat]** Esri World Imagery, **[plan]** UCalgary floor plans, **[inferred]** deduced, not seen.

## Frames

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/521659157
(51.0786424, -114.1303086). The 1967 part is drawn on MSC's grid (`U`, `V`, `XY` in build.py:
u along the long SE walls, v towards NW). z = 0 = floor 01 = MSC F1 = 1109.25 m HRDEM, the same
datum as `models/MSC` (the HRDEM ground datum 1109.45 m is z 0.2). The site rises ~3.5 m to the
N court only: `grade()` in build.py reads ground samples taken from the DTM 2.5 m outside each wall (S and E
sides 0.3, E gable lawn 1.4, N court 3.7) and window rows start there [lidar]. The plane used before put the
NE doors 2 m above the pavement. The kit render ground is flat at z 0, so N-side cmps show
walls down to z 0.

The previous model used the City of Calgary 3D Buildings datum (1111.94 m, the N-side grade); it
was 2.7 m too high.

## Sources and dates

| Source | Date | Faces | Use |
|---|---|---|---|
| ../refs/ref1_daderot.jpg (Commons, Daderot, CC0) | undated, after 2002 | E face of the hall wing | committed cmp `renders/cmp_ref1_daderot.jpg` |
| Google Street View, UC Geospatial photo spheres (`agent-browser`, session MH) | Jun-Jul 2026 | S (hall wing, SW entrance, 1967 block), NW, NE, N, W, SE, SW | facades, materials, rhythm; view-only cmps in `renders/view_only/` |
| NRCan HRDEM 1 m DSM/DTM (`lidar_heights.py`) | 2020 | roofs, grade | every height |
| Esri World Imagery zoom 20 (`refs/view_only/vo_esri_z20.jpg`, `vo_top_sat.jpg`) | recent | roof | outlines, metal core roofs, green atrium roof, rooftop units |
| OSM way/521659157 | - | footprint | all outer walls |
| City of Calgary aerial, 0.094 m/px (`local/remodel/aerial_2026/MH.jpg`, view-only; roofs lean about 0.17 m W per metre of height) | Sep 2026 | roof | hall outline, slabs, blades, terraces, monitors, green roof, roof colours |
| UCalgary floor plans (`plans/`, B1-04) | 2020 | - | storey count; plan/OSM IoU 0.894, OSM used |

Street View worked (UC Geospatial spheres; Google car panos rendered black, sv_e/sv_e2/sv_n are
blank). Trees hide most of the SW and SE faces and the E lawn side. No free photo other than ref1
was found (Commons, Flickr, KartaView, UCalgary pages, CANA, architectuul searched).

## Massing (heights z, model frame)

| Item | Value | Source |
|---|---|---|
| 1967 block and N wing roofs (zones w_a, w_n, w_s1-3) | 11.4, parapet 11.9 | [lidar] 11.5 peak, 953 m2 |
| Low wing at MSC (w_sl) | 7.3 | [lidar] |
| Low block bay in the S court (w_p) | 4.4 | [lidar], [seen sv_s4] |
| Upper square block (plan 04), 31 x 31 m on the 1967 grid | roof 14.7, parapet 15.2; NE strip 15.6 | [lidar] 14.5 peak, [sat], [plan] |
| Stair tower S of the square | 14.2 | [lidar] |
| Two silver ribbed monitors: E-W 14.8 x 5.4 m, N-S 7 x 15.2 m, ducts beside them | 15.3 | [sat Sep 2026], [lidar] |
| Five-sided grey-green hipped roof with a lantern | 16.0, lantern 17.2 | [sat Sep 2026], [lidar] 17.1 |
| N annex (x 3..12, y > 26) | 7.7 | [lidar] 7.9 |
| Hall box (x 2.3..50.5, y -5.9..19.4), chamfered E corners, a bump for the name board on the S side | roof 9.8; S walls lean 0.9-1 m, the others stand upright | [sat Sep 2026], [lidar] |
| Entrance bay (E of the tall pier) | roof 8.5, glazing head 9.0 | [seen sv_sw_2, sv_lobby], [lidar] 8.3 |
| Tall slot wall / tall pier | 12.9 / 14.9 | [seen sv_sw_2], [lidar] 14.8 |
| Low wall in front of the slot | 6.0 falling to 4.5 | [seen sv_sw_2] |
| Lobby roofs S (W part) / S (E part) and E / N | 4.7 / 5.7 / 5.6 | [lidar] |
| Wedge slabs S / N | 6.85 falling to 5.45 (E two 6.9 to 5.8) / 7.3 falling to 6.5 | [seen sv_lobby2, sv_lobby], [lidar] / [lidar], shape [inferred] |
| E blades, S to N | 7.0, 10.2, 7.5, 7.6 at the front | [seen ref1], [lidar] |
| N court pavilion / blank block | 8.5 / 12.5 | [seen sv_main_n], [lidar] |
| S court (open, planters) | not built over | [sat], [seen sv_s4] |

## Facades

| Face | Description | Mark |
|---|---|---|
| 1967 S, SE, NW | cream precast; recessed ground glazing, upper glazing between deep precast fins, deep fascia | [seen sv_s4, sv_nw] |
| 1967 W | blank concrete walls, square block blank precast panels with one reveal | [seen sv_w] |
| N court | glazed pavilion in a silver grid, dark slot with a spandrel, blank precast with panel joints and a grey door, then four slim columns before a dark two-storey recess with the doors | [seen sv_main_n, May 2026] |
| Stepped N wing | split-face buff block, recessed ground glazing (3.4 m) and an upper ribbon | [inferred] from sv_nw |
| S lobby | free-standing wedge slabs of split-face block, both ends leaning, tops falling E; between them glazed slots, 6 rows, silver-beige bars | [seen sv_lobby2, sv_lobby, Jun 2026] |
| Main S entrance | glazed bay 5.8 x 8.6 m: 2 lights, broad post, 4 lights, smooth end pier, 8 rows, pale beige frames; two door pairs at the foot, solid up to 1.35 m. Above and behind it the E end of the 1967 block: smooth cream panels in a 2 m deep fascia over dark glazing and fins. W of it the tall pier, a smooth strip and a slot 3 lights wide | [seen sv_sw_2, sv_lobby, Jun 2026] |
| NE entrance | plain block, 4 pale leaves with transoms under a flat canopy, clerestory 4 x 3 lights with a rising head, block post; the glazing past the post [inferred] | [seen sv_ne, May 2026] |
| E gable | metal down to z 4, block panel 6.1 x 5.5 m, pale foot with two doors, two pairs of blades with terrace glazing between them, low walls | [seen ref1, 2013: the newest photo of this face]; plan confirmed by the Sep 2026 aerial |
| N lobby | slabs and slots as on the S side | [inferred], plan [sat Sep 2026] |
| N annex | block with a glazed band under the roof | [inferred from sv_n2] |
| Hall box | brown-grey standing-seam metal, (117,114,95) in sun | [seen sv_lobby2, Jun 2026] |
| Roofs | beige gravel (164,157,139), silver monitors, dull grey-green hipped roof (100,102,85) | [sat Sep 2026] |

## Remaining [inferred] and known gaps

- N annex and N wing glazing layout (only sv_n2 and sv_nw, partly hidden by trees).
- Rooftop unit positions and sizes beyond the larger ones the LiDAR shows.
- The vo_sv_nw camera does not line up well (pano position uncertain); used for materials only.
- Split-face block is `cf_sandstone` with its texture scaled to 0.4 x 0.2 m units (no rock-faced block in the library); unit size judged from sv_lobby.
- E gable: the glass between the blades looks narrower than in ref1 (2013). Kept: the blades follow the Sep 2026 aerial.

## Entrances (OSM node positions [seen in OSM]; looks per row)

Retagged 2026-12-21. The SV panos lie 1-2 m off their URL and their headings read 5-7 deg high; the `vo_sv_*` cameras
were fitted to the slab feet. Door floor = `grade()` at the wall. Render ground is flat: use `MK_GROUND=3.6` for ent_n.

| ent_ cam | OSM node (model x, y) | Tags | Model | Mark |
|---|---|---|---|---|
| ent_n | (-31.6, 8.1) | entrance=main, door=hinged, level 1 | 4 leaves at the back of a 1.3 m recess, 4 precast columns, opener post | columns and recess [seen sv_main_n, 2026-05]; leaf count [inferred], hidden by a pine |
| ent_s | (-11.6, -23.5) | entrance=main, door=hinged, level 0 | pair of dark doors, transom, 0.3 m recess | [inferred]: no pano coverage (tree + sculpture box block sv_main_s) |
| ent_lobby | (4.4, -18.1) | entrance=yes | two pairs of silver-beige doors at the foot of the entrance bay | [seen sv_lobby, sv_sw_2, 2026-06] |
| ent_lobby2 | (16.1, -16.3) | entrance=yes | single door with a transom in slot 1 | [seen sv_lobby2, 2026-06] |
| (same view) | none | - | single door in slot 2 | [seen sv_lobby2, 2026-06] |
| ent_ne | (45.8, 25.5) | entrance=yes, level 0 | 4 leaves with transoms, flat canopy; centre 2 m S of the node | [seen sv_ne, 2026-05] |

The "SW portal" doors of the earlier model are gone: the photos show a closed low wall there, and its doors are the ones
at node (4.4, -18.1).

Remaining [inferred] / not matched:
- The second gabled door bay on the right of sv_ne belongs to the building across the path, 10 m from the pano.
- The left shoulder of the blank wall in the N court slopes in the photo; the model keeps it level.
- NE white tube rail around the planted bed not modelled.
- Name board on the hall: dark board with "MacEWAN HALL" in pale letters [seen sv_lobby2, Jul 2026].
- Not modelled: (-31.7, -45.8) shop (MSC side), (-59.4, -36.7), (-69, -40.5), (-83.4, -9.1) (MSC / far W, beyond
  8 m of this footprint), service (-14.7, -54.6), (-47.6, -56.5), (46.4, 42.9) (13 m off): no pano.
- Street View checks: the `vo_sv_*` cams (pano position uncertain, render ground flat) only roughly align;
  `renders/view_only/` (gitignored) holds the cmps. Mapillary, Flickr, ucalgary.ca not tried.
