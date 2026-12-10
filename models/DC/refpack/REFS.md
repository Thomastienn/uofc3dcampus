# DC reference pack

Dining Centre (building 7, 124 University Gate NW), University of Calgary. Built 1965;
architect Alberta Dept. of Public Works, contractor Poole Construction (UCalgary Facilities
page). Interior renovated 2018 as "The Landing". Maclean's calls it "tent-like".

Marks: **[seen]** = visible in a listed photo or the satellite, **[plan]** = from the floor plans,
**[data]** = City of Calgary 3D Buildings, **[lidar]** = NRCan HRDEM 1 m DSM/DTM 2020 (view-only raster, `lidar_heights.py`), **[sat]** = Esri satellite, **[inferred]** = deduced, not seen. Model frame:
metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/25603078 (51.0758705, -114.13348).

## Photos and data

Committable: `../refs/ref1_aerial.jpg` (Qyd, CC BY 2.5, crop of File:UofC-Aerial.JPG). Winter
oblique from the S, ~45 deg elevation. Shows the roof, the drum and the S/SW faces (mostly
behind trees). Camera fit rms 14.4 px (11 points: 5 eave corners, 6 drum corners; the picks
date from the first pass and the aerial is ~0.4 m/px, so it is used for the cmp only).

View only (`../refs/view_only/`, `../renders/view_only/`):
- Esri satellite, 120 m box. `renders/view_only/blend_top_sat.jpg` (straight-down render blended
  over it) matches the roof edge, the hip seams, the drum and the wing to about 1 m.
- UCalgary Facilities hero photo of the NW entrance. `renders/view_only/cmp_vo_hero.jpg`.

City of Calgary 3D Buildings, struct 1383020: ground 1107.06 m at (-19, 27) (NW, entrance side)
to 1109.24 m at (34, -15) (E, by the loading wing); rooftop max 1118.85 m at (0, -14) (drum).

Not found: any free ground-level photo, and no non-free photo of the N, NE, E, SE, S or SW
faces. Checked: Commons search and geosearch (350 m), Flickr web search, KartaView (no
imagery within 150 m), UCalgary news, alumni, ancillary and residence pages, the 2026-27
residence viewbook, the UCalgary digital collections (blocked to curl).

## Plans

- F01 outline vs OSM IoU 0.93; the sheet footprint centroid is within 0.4 m of OSM (offset
  (0.34, -0.27) m). The satellite agrees with OSM, so OSM is used and the plan is not
  used for placement.
- F02 is a 452 m2 octagonal mezzanine inside the central drum [plan].
- B1 is a full basement with tunnels N (International House) and S [plan]; below grade, not
  modelled.

## Massing

| Item | Value | Mark |
|---|---|---|
| Footprint (roof edge) | Irregular octagon: the 8 straight edge lines of the OSM way, intersected. Face apothems 29.6 (NE) to 34.5 m (E), so not regular. IoU 0.987 vs OSM with wing and annexes | [seen] satellite + OSM |
| Perimeter wall | 0.6 m inside the roof edge, glazing z 0-6.2 between white piers 0.6 x 0.35 m every ~3.35 m (old build: top 5.6) | [seen] hero photo (glazing runs well above the canopy); top height [inferred] |
| Fascia | z 6.2-7.4 (old build 5.6-6.4), light cream, soffit | colour [seen] aerial; top 7.4 [lidar] (E/S edge cells read 7.3-7.4); base [inferred] |
| Lower roof | 8 hipped panels from the eave (7.4) up to the drum base (8.35); grey membrane | [lidar] level 8.3 m (1780 m2) = 8.35 in the model frame (datum is 0.1 m below the NW grade); hips [seen] satellite + aerial. N/NW edge cells read 8.4-8.6, so the eave is probably ~1 m higher there: not modelled |
| Drum | Regular octagon, circumradius 12.7 m, centre (0.0, 0.9), same 7.5 deg orientation; walls 8.35-11.45, parapet to 11.75 | [seen] satellite (plan); roof [lidar] 11.7 m (440 m2); City 3D 1118.85 - ~1107.2 = 11.65 m [data] agrees; base [inferred]. The coarse aerial fit prefers the drum ~2 m further S (rms 9.7 vs 14.4 px); the 0.12 m/px satellite wins |
| Drum roof units | 4 boxes at the satellite positions, 1 m tall | [seen] satellite; height [inferred] |
| Loading wing | OSM wing on the SE face, flat roof 7.4 plus 0.4 parapet (old build: 4.5), double dock door on the E face | [seen] satellite (roof, truck at the dock); roof [lidar] 7.3-7.8 over ground +1.7; walls, door [inferred] |
| Annexes | Small flat boxes where OSM / City 3D stick out of the octagon lines: E/NE corner, SW/S corner (3.6 m), N vestibule (City 3D only, 3.0 m) | [seen] satellite (plan); E and S roofs 7.5 / 7.4 [lidar]; N vestibule 3.0 [inferred] |
| N link stub | 3 m stub N of the NE corner toward the building N of DC (half of the ~6 m link) | [seen] satellite (plan); height [inferred] |
| NW entrance | Glazed vestibule 8.2 x 3.6 m, z 0-2.7, under a 3-gable folded-plate canopy 11 m wide, 4.3 m deep from the wall, eaves 3.0, ridges 3.6, black posts | [seen] hero photo + OSM bump |
| Ground | Slopes ~2.2 m up from NW to E/SE. The model keeps z = 0 at the NW entrance grade; on the E side about 2 m of the wall is below grade | [data] |

## Facades

| Face | Treatment | Mark |
|---|---|---|
| NW (entrance) | Dark glazed bays between white precast piers ~0.6 m wide every ~3.3 m (photo-measured from the door width) | [seen] hero photo |
| W, SW, S | Same | [seen] aerial shows a dark band under a light fascia; detail [inferred] |
| N, NE, E, SE | Same | [inferred] (no photo) |
| Drum walls | Cream precast band, no windows | [seen] aerial (colour); clerestory windows, if any, [inferred] absent |
| Wing, annexes | Board-formed concrete / cream precast | [inferred] |

## Heights (LiDAR, 2020 NRCan HRDEM, `refs/view_only/lidar_heights.txt`)

Datum (10th pct of the ground outside the walls) 1107.31 m asl; NW grade is -0.1 m. Ground by
side [lidar]: N +0.4, NE +1.6, E +1.9, SE +1.7, S +1.5, SW +1.5, W +0.5, NW -0.1. Roof levels:
8.3 m (1780 m2), 11.7 m (440 m2, drum), two 16 m2 patches at 14.3-14.5 m (position not in the
histogram; probably trees or a rooftop item, not modelled). Footprint 3537 m2. Trees read as roofs
(W and SW cells 12-18 m are trees). The render ground is flat, so doors on the E/S sides sit at
their side's ground z (1.5-1.9 m) while the walls run down to z = 0.

## Entrances (all via `ak.entrance`; OSM node ids unavailable: Overpass blocked, positions from osm_paths.json)

| Door | Position (model frame) | OSM tags | Look |
|---|---|---|---|
| NW main | canopy front, nodes (-15.8, 30.1) and (-19.6, 27.9) | entrance=main, level 0.5, wheelchair=no | [seen] hero photo: glazed vestibule 8.2 x 3.6 m, two white-framed double-door pairs at the left and centre (long mullioned glazed run to the right, no further door pairs) with transom, 3-gable folded-plate canopy on 4 black posts (11 m wide, 4.3 m out), dark fascia, white piers and dark glazing above. Door-pair positions [seen sv 2020-04 hero]; leaf width, transom height [inferred]. Photo shows 4 canopy gables, model 3 (OSM width kept); planters/bins by posts not modelled |
| N annex | (2.7, 29.0), W face of the N vestibule | yes, hinged, level 0, wheelchair=yes, access permissive | position OSM; look [inferred]: double glass doors, small canopy, opener post |
| N link | (18.4, 24.2), W face of the link stub | yes, hinged, level 1, wheelchair=yes, automatic_door=no | position OSM; look [inferred]: single glass door, opener post |
| S | (-6.5, -35.5), S face | yes, level 0.5 | position OSM; look [inferred]: double glass doors, canopy |
| SW exit | (-29.2, -12.6), SW face | exit, double, wheelchair=no | position OSM; look [inferred]: double glass doors, canopy |
| NE emergency x2 | (20.7, 20.1) and (31.0, 6.9), NE face (the second is 2.4 m off the OSM edge) | emergency, access private | [inferred]: single solid dark door |
| Dock | E face of the loading wing, u 1.5-5.0 | none in OSM | [inferred]: double dock door |

Not modelled: (20.9, 39.1) emergency and (39.2, 37.5) main, 14-25 m off the footprint (neighbour to the N).
No eye-level photo exists for any door but the NW one (Street View not captured).
Cameras `ent_<face>` in `build.py`; before/after of the NW door: `renders/cmp_ent_NW_before_after.jpg`
(old modelkit build | new). `renders/view_only/cmp_vo_hero.jpg` compares to the hero photo (framing is loose).

## Kit gaps

- Projecting vestibule: built by hand (an `ak.Wall` in front of the facade plus `ak.curtain` side walls) with `ak.entrance` on its front.
- Folded-plate (gable) canopy: hand-made faces; `ak.canopy` is flat only.
- Eave heights that follow rising ground (7.3 on the E/S side, 8.4 on the N): no sloped-fascia helper.

## Photo pass (hero only)

Only the UCalgary hero photo exists; no Street View URL or free photo shows any other face. [seen] now: NW door-pair layout. Still [inferred], no photo: N annex, N link, S, SW, NE emergency x2, dock doors; wall, trim, roof colours and window rhythm on all faces but NW; planters. `renders/view_only/cmp_vo_hero.jpg` (not committed) compares the NW view.
