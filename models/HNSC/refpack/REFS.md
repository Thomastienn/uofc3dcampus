# HNSC reference pack

Hunter Student Commons, University of Calgary (460 Campus Lane NW). New 4-storey building of
glass, concrete and steel on the site of the 1963 MacKimmie Block (demolished summer 2020);
opened October 2022. Architect DIALOG, structure Entuitive, contractor Stuart Olson. Part of the
net-zero-carbon MacKimmie Complex with MacKimmie Tower (MT), which its SSE wing adjoins.
Facade: double-skin glass curtain wall with solar cells near the E corner, an open steel trellis over the
roof, three tilted skylight drums ("vessels") over the atrium, an A-frame entrance at the E corner.

Marks: **[seen]** = visible in a listed photo, **[plan]** = read from the floor plans,
**[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/990521865
(51.0779584, -114.1291821).

## Photos

No committable photo exists (see `../refs/SOURCES.md`). View-only photos in `../refs/view_only/`:

| File | Face / viewpoint | Features |
|---|---|---|
| vo_uc_spring2023_037.jpg | ENE end from the E lawn (Prairie Chicken sculpture); MT behind | Beige opaque ground storey with a dark glazed band in its top ~30 %, 3 glass storeys, trellis 3-4 m above the wall top and overhanging the ENE end, A-frame leg at the E corner. Camera fit `vo_037` |
| vo_uc_vstrat_ext.jpg | SE face of the bar from the SE path | Dense PV checker on storeys 2-4, white ground storey with a row of small windows and a glazed band above, A-frame at the E corner, trellis. Camera fit `vo_vstrat` |
| vo_uc_dsc06347.jpg | SE face, frontal, from the lawn | Same as above; A-frame leg from about storey 3 down to the ground |
| vo_uc_220914_043.jpg | E corner, close, from the plaza | A-frame portal on the corner, apex ~10 m, legs ~6-7 m along each face; corner edge continues above the apex |
| vo_kh_142630.jpg | SE face and ENE end from the SSE, long lens, MT at left | Trellis rises toward the ENE end (1-1.5 m over the wall top at the WSW end, ~3 m at the ENE end); the SSE wing is about bar height with a flat roof |
| vo_uc_spring2023_010.jpg | Plaza between MT and the wing | Wing ENE face: 4-storey glazing, glazed entrances, cantilevered box at storeys 2-3 |
| vo_uc_launch_mk2_6952.jpg | ENE end from the lawn, launch day | Same face as 037 |
| vo_esri_sat.jpg | Roof, Esri World Imagery, 150 x 150 m | Trellis over the whole bar (not the wing), three elliptical skylight drums, plain white wing roof, small pods along the NW face |
| sv_*.png | all faces but the one against MacKimmie Tower | Google Street View, Jun-Sep 2026; what each shows is in `../refs/view_only/SHOTS.md`. **These decide the facades**; the undated and 2022-2023 photos above only fill gaps |
| local/remodel/aerial_2026/HNSC.jpg | Roof, City of Calgary aerial, Sep 2026, 0.094 m/px | Trellis, roof boxes, skylights, pods |

## Satellite lean

The Esri tile is off-nadir: MT's roof (69 m above ground, city data) sits 25.7 m E and 2.2 m N of its
base, so roof features move 0.367 m E and 0.032 m N per metre of height. With that shift at 21 m the
OSM ring matches the roof edge of the bar and the wing, so the OSM footprint is kept as is. The first
pass placed the drums without this correction, about 8 m too far ENE.

## Heights

The City of Calgary "3D Buildings - Citywide" set predates HNSC. Inside the HNSC footprint it still holds
the demolished MacKimmie Block (struct 1557102, ground 1108.3 m, rooftop 1129.86 m) and a low
structure (4890, rooftop 1119.25 m), so it cannot give HNSC heights. Ground there is 1108.2-1109.3 m,
so the site is flat.

Photo measurements: at the N corner in 037 the ground storey is 0.29 of the wall height, with the dark
glazed band in its top 2 m. At the E corner in vstrat the A-frame apex is 0.51 of the wall height. A
least-squares camera fit on 037 (camera 4 m up) fits best with the wall top at 20.5-21.5 m (rms
10.6 px at 20.5 m; rms 14 px at 19.5 m). The model keeps 20.5 m so MT's `HNSC_TOP` is unchanged.

## Massing (rebuilt 2026-12-21)

| Item | Value | Mark |
|---|---|---|
| Footprint | OSM ring without its five window pods (10 of 47 corners); the pods are separate boxes | [seen] sv_nw_pods, sv_wsw_end, aerial 2026-09 |
| Storeys | 4 | [seen] |
| Ground storey | 0 to 4.1 m, set back 0.5 m behind the skin above | height [seen] sv_nw1, sv_nw2, sv_wing; set-back [seen], depth [inferred] |
| Skin rows | 4.1, 4.7, 6.0, 10.4, 14.8, 19.1, 20.25 m: thin strip, spandrel, three tall panes, top strip | [seen] sv_wsw_end, sv_nw1, 037 |
| Wall top | 20.5 m, unchanged (MT's `HNSC_TOP` depends on it); roof slab 19.4 m | [seen] 037 fit |
| Window pods | A and C (NW face) at storey 2, D at storeys 2-3, B at storeys 3-4, E (WSW end) at storeys 3-4; plans from OSM; soffit and top heights from the photos | [seen] sv_nw_pods, sv_nw2, sv_wsw_end 2026 |
| Wing pod | 6.8 x 3 m, 5.1 to 12.4 m, over the plaza door; not in OSM. Under its window a rounded polished metal hood (quarter ellipse 1.2 x 1.5 m), diagonal strut below | [seen] sv_wing, sv_aframe, TFDL `sv_E_far.png` (all Jul 2026), aerial |
| Stair tower | concrete, wing SW corner, one column of windows, wall height | [seen] sv_wing_from_s, sv_wsw 2026-09; height [inferred] |
| A-frame | cut from 6.5 m along each face at 4.1 m up to 11.5 m on the corner edge; flat glazed portal between the cut ends, two 0.55 m legs, ribbed hood | [seen] sv_aframe, sv_aframe_b 2026-07 |
| Roof trellis | 86.6 x 32.2 m, edge beam top 21.7 m (WSW) to 23.5 m (ENE), ladder 2.4 m wide all round, cross beams ~8 m, closer purlins over the roof boxes | [seen] 037, aerial; heights by proportion; the real grid is finer |
| Roof | two low boxes under the trellis ends, three oval skylights with white rims, grating strips behind the parapet | plan [seen] aerial 2026-09 (moved back 4.2 m W-E by its lean); heights [inferred] |
| Roof ducts | three round ones 1.95 m thick from under the trellis down to the skylights, a square L-shaped one 1.65 m wide at the wing | plan [seen] aerial 2026-09, moved back (3.5, -0.6) m; that they lie on the roof [inferred], the round ones' shadows agree |
| White portal at the main door | two columns (0.8 and 0.6 m) and two beams around the TFDL bridge, which is part of `models/TFDL` (its own cream piers, `PIER_X`, stand 2 m W of this portal and are not in the photos) | [seen] sv_wsw, sv_wing_from_s 2026-09; place from the aerial |
| Basement | none exposed; the well at MacKimmie Tower keeps its LiDAR depth (PIT in build.py) | [lidar] |

## Facades (Street View Jun-Sep 2026; no part is copied from an older photo unless said)

| Face | What is built |
|---|---|
| all | modules of 1.5 m; clear lower part of each tall pane, lighter floor-slab zone above, spandrel row |
| SSE | light vertical fins 0.15 m deep, full-height ground glazing with silver mullions (no concrete, no small windows: those came from an older photo). Lighter glass than the other faces; behind it, drawn on the pane: lit ceiling band, steel zigzag, thin rods and shade lines per storey, seven white blinds on storey 2 by the wing [seen sv_wing, Jul 2026]; zigzag pitch [inferred] |
| SSE stub W of the main doors | ground storey of grey metal panels over its whole 8 m [seen sv_wsw, Sep 2026] |
| SSE and ENE near the E corner | dark solar-cell strips, half a module wide and half a storey high: SSE about 80 % of the half modules for 18 m, none after 23.5 m; ENE 60 % for 11 m, none after 15.5 m [seen sv_aframe, sv_aframe_b, Jul 2026; 037, May 2023]; which cells are dark is a seeded random [inferred] |
| ENE ground | neutral light-grey metal panels, 1.45 m [seen 037, sv_aframe_b] |
| NW, WSW | plain glass, dark thin mullions, no solar cells [seen sv_nw1, sv_nw2, sv_nw_pods, sv_wsw_end] |
| Wing ENE | glass with light fins, ground storey of 9 metal panels, concrete next to the tower, glazed lobby at the door |
| Wing WSW | glazed lobby, glass at the bridge, grey metal screen from 10.4 m up [seen sv_wing_from_s] |
| Wing SSE, against MacKimmie Tower | no photo: plain curtain wall as before [inferred] |

Colours: 7 library materials. All glass but the skylights, stair windows and the hidden wing face is `cf_glass_clear`, darkened by vertex tint per zone,
so lo and md keep the tone of hi. Pods, panels, hood and legs are `cf_metal_white` darkened; pod windows `cf_glass_green`.

## Entrances (OSM nodes from `osm_doors.py HNSC`; Overpass blocked, so no node ids: positions are osm_paths.json nodes)

| Camera | Door | Position (x, y) | Look | Mark |
|---|---|---|---|---|
| `ent_aframe` | A-frame, OSM entrance=yes, door=double, wheelchair=yes | (50.7, 16.6), built in the portal at (51.9, 16.6) | one 2-leaf door with side glass, 1.5 m behind the legs | look [seen sv 2026-07]; opener post [inferred] |
| `ent_wsw` | entrance=main, wing WSW | (-7.6, -26.2) | 3 units (6 leaves), transom row, glazed lobby, TFDL bridge overhead | look [seen sv 2026-09]; steps and rails not built (flat model ground) |
| `ent_wing` | wing ENE face | (12.8, -15.7) | door + side unit under the edge of the wing pod | [seen sv 2026-07] |
| `ent_nw1` | bar NW face | (29.5, 35.0) | 1 unit, 2 leaves, silver frame, flush | [seen sv 2026-06] |
| `ent_nw2` | bar NW face | (-11.3, 11.5) | 1 unit, 2 leaves, silver frame, flush; back on its OSM node now that the wall is straight | [seen sv 2026-06] |

The OSM node at (-32.4, -41.1), level=1, is 21 m outside the footprint: not modelled. A door pair at the foot of the stair tower
[seen sv_wing_from_s] has no OSM node: not modelled.

## Not built, though seen

The name "Hunter Student Commons & MacKimmie Tower" with its red bar is on the wing ENE face by the door [seen TFDL sv_E_far, Jul 2026].

Other wall signs, steps and rails at the main door (they lead down from the forecourt; the model ground is flat), the fan unit beside the square roof duct and the
finer half of the trellis grid.

## Camera check

`sv_wsw` was refitted on three wall corners of the forecourt (fit within 0.05 degrees): camera (-23.0, -41.1), heading 78, not the 62 of the URL.
