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
N: ground beside the walls is a plane fitted to the DTM (`grade()` in build.py, rms 0.7 m) and
window rows start at that grade [lidar]. The kit render ground is flat at z 0, so N-side cmps show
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
| L-shaped core with grey metal roof | 15.3 | [lidar], [sat] |
| Green hipped atrium roof with glazed lantern | 16.2, lantern 17.2 | [sat], [lidar] 17.1 |
| N annex (x 3..12, y > 26) | 7.7 | [lidar] 7.9 |
| Hall box (x 3..50, y -7.5..20), chamfered E corners | eave 8.6, roof 9.8 | [lidar] 9.5 peak, [seen ref1] lean-in |
| Hall-wing lobbies S / middle / N | 4.4 and 5.6 / 5.3 / 5.9 | [lidar] 4.5, 5.7, 5.7 |
| Tall block piers: E recess 10.0 and 7.6, SW entrance 13.6 | | [seen ref1, sv_s1], heights scaled from photos |
| S court (open, planters) | not built over | [sat], [seen sv_s4] |

## Facades

| Face | Description | Mark |
|---|---|---|
| 1967 S, SE, NW | cream precast; recessed ground glazing, upper glazing between deep precast fins, deep fascia | [seen sv_s4, sv_nw] |
| 1967 W | blank concrete walls, square block blank precast panels with one reveal | [seen sv_w] |
| NW wing W wall (x ~ -27) and stepped N wing | split-face buff block; blank N end, recessed ground glazing (3.4 m) and an upper ribbon | [seen sv_nw]; N wing faces [inferred] from it |
| Hall wing lobbies | split-face buff block; short sawtooth returns glazed almost full height with one transom | [seen ref1, sv_s1, sv_s3, sv_ne] |
| SW hall-wing entrance | tall glazing between two block piers | [seen sv_s1] |
| N annex | block with a glazed band under the roof | [inferred from sv_n2] |
| Hall box | dark standing-seam metal leaning in above the eave | [seen ref1, sv_s3] |
| Roofs | light gravel ballast (tinted toward grey), grey ribbed metal core roofs, green atrium roof | [sat] |

## Remaining [inferred] and known gaps

- N annex and N wing glazing layout (only sv_n2 and sv_nw, partly hidden by trees).
- Tall pier heights (LiDAR does not resolve 1.4 m piers).
- Rooftop unit positions and sizes beyond the larger ones the LiDAR shows.
- The vo_sv_nw camera does not line up well (pano position uncertain); used for materials only.
- Split-face block is `cf_sandstone` tinted (no split-face block in the library).

## Entrances (OSM node positions [seen in OSM]; looks per row)

Retagged 2026-12-10 against Street View (view-only `refs/view_only/SHOTS.md`, UC Geospatial spheres
May-Jun 2026, tags `[seen sv <date>]`). Door floor = `grade()` at the wall. Render ground is flat, so
doors on the raised N and E sides float in the `ent_*` renders. Frames: dark bronze on the 1967 block,
pale grey (`cf_concrete_grey`) on the 2002 wing.

| ent_ cam | OSM node (model x, y) | Tags | Model | Mark |
|---|---|---|---|---|
| ent_n | (-31.6, 8.1) | entrance=main, door=hinged, level 1 | 4 leaves (3-4 dark bays), flat cream canopy on 4 slim cream columns, opener post | [seen sv 2026-05 sv_main_n]: columns, canopy, dark bays; leaf count/transom [inferred], hidden by a pine |
| ent_s | (-11.6, -23.5) | entrance=main, door=hinged, level 0 | pair of dark doors, transom, 0.3 m recess | [inferred]: no pano coverage (tree + sculpture box block sv_main_s) |
| ent_sw | none (portal) | - | tall glazed bay between block piers, flush pale-grey pair under the first transom, no canopy, no steps | [seen sv 2026-06 sv_sw, sv_lobby, sv_sw_2]; a possible 2nd pair [inferred]: the portal is only 4 m wide, photos disagree |
| ent_lobby | (4.4, -18.1) | entrance=yes | single tall grey glazed door + transom, flush | [seen sv 2026-06 sv_lobby2] |
| ent_lobby2 | (16.1, -16.3) | entrance=yes | single grey glazed door, flush | [inferred]: sv_lobby2 shows a bay right of slab 2, unconfirmed |
| ent_ne | (45.8, 25.5) | entrance=yes, level 0 | pair, cream/tan frames, transom, 0.1 m recess, level pavement | [seen sv 2026-05 sv_ne] |

Facade colours and rhythm compared with the photos (2026-12-10): 1967 cream precast and block tints match
(block tint desaturated: photos read grey-buff); 2002 wing glazing (dark tinted, thin pale mullions) and dark
standing-seam wall match [seen sv_lobby2, sv_ne].

Remaining [inferred] / not matched:
- Lobby S slabs: photos show two big tilted split-face slabs ~6-7 m tall; the model keeps the LiDAR 4.4-5.6 m
  sawtooth with a 0.5 m back-lean only on long free walls. Slab height and lean not modelled exactly.
- NE second glazed pair on the block pier (position not in OSM, no coordinates) not modelled; NE white
  tube rail around the planted bed not modelled.
- Signage boards above the lobby slabs (not modelled, no signage rule).
- Not modelled: (-31.7, -45.8) shop (MSC side), (-59.4, -36.7), (-69, -40.5), (-83.4, -9.1) (MSC / far W, beyond
  8 m of this footprint), service (-14.7, -54.6), (-47.6, -56.5), (46.4, 42.9) (13 m off): no pano.
- Street View checks: the `vo_sv_*` cams (pano position uncertain, render ground flat) only roughly align;
  `renders/view_only/` (gitignored) holds the cmps. Mapillary, Flickr, ucalgary.ca not tried.
