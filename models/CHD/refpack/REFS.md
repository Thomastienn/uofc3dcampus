# CHD reference pack

Craigie Hall Block D (built 1965 as part of Calgary Hall, renamed 1987), University of
Calgary. The six-storey slab of the Craigie Hall complex (blocks C-G), between CHE (W) and
CHC (NE). Sources, URLs and licences: `../refs/SOURCES.md`. No renovation of the CHD
envelope was found; the May 2026 Street View matches the 2011 and 2016 photos.

Marks: **[seen]** visible in a listed photo or Street View, **[plan]** read from the floor
plans in `plans/`, **[lidar]** NRCan HRDEM 1 m (2020), **[sat]** Esri World Imagery,
**[inferred]** deduced, not seen.

Frame: metres, +X east, +Y north, origin = centroid of the CHD plan outlines (51.0764481,
-114.1296185; no OSM way for the block alone). z 0 = F01 floor = 1108.7 m asl
(`data/floor_levels.json`), 1.6 m above the LiDAR datum 1107.09 m. `build.py` lays geometry out
in slab coordinates u (along the slab, 29.5 deg N of E) and v (across, towards NNW).

## Sources and dates

| Source | Date | Faces |
|---|---|---|
| Street View photosphere (UC Geospatial) at (-1.5, -28.8) | May 2026 | SE face, west part; west glass stair |
| Street View photosphere (UC Geospatial) at (55.1, -8.8) | May 2026 | SE east end, glass stair, stone, P1, overhang (CHC in front) |
| ref1_jgcab (Wikimedia, CC BY-SA) | 2016 | SE face, east end, P1 |
| fl_5858424313 (Flickr, view only) | 2011 | NW face east part, stone NE core with glass strip |
| Esri World Imagery z20 | recent | roof |
| LiDAR DSM/DTM | 2020 | all heights |

No Street View or free photo covers the NW face west of the core or the west core's W/NW faces.

## Massing

| Part | Footprint (u, v) | z | Mark |
|---|---|---|---|
| Slab | u -21.3..20.1, slot plane v -7.65 / 5.95, piers 0.4 proud | -1.8..26.0 roof, 26.6 coping/teeth | [plan] [lidar 27.6 above datum] |
| Storeys | 6 x 4.35 m (F01-F06), B1 below | | [lidar roof / 6; matches CHC] |
| West core | u -25.65..-21.3, v -4.3..9.3, NW bump to u -18.6 | to 26.6 | [plan F04] [lidar 25.6-25.9] |
| F01 vestibule | u -25.65..-21.1, v 9.3..12.3 | 0..4.0 | [plan F01] height [inferred] |
| East core + glass stair | u 19.8..24.66, v -7.1..7.65 | to 26.6 | [plan F04] [lidar 27.7] |
| F04-F06 overhang over CHC | u 24.6..28.1, v -1.0..7.65 | 13.02..26.0 | [plan F04-F06]; walls start 2 cm above the CHC roof (13.0), no gap [seen SV east] |
| P1 stone tower | u 19.8..28.1, v -1.0..7.65 | 26.0..30.2 | [plan P1] [lidar 31.8 above datum] |
| NE F01 bump | u 19.9..24.3, v 7.65..8.9 | 0..4.2 | [plan F01] height [inferred] |

Ground: SE side 1.6 m below F01, NW and E sides at F01 level [lidar]; walls start at -1.8.

## Facades

SE slab face:
- 13 light grey-beige precast piers, 12 slots 1.4 m wide on a 3.05 m bay [plan saw-tooth, seen SV].
- In each slot per storey: exposed-aggregate spandrel panel, then a window ~1.4 m tall with a
  centre mullion, recessed 0.15 m [seen SV detail]. Taller F06 windows under the fascia [seen ref1].
- B1 windows low in the middle slots where the grade drops [seen SV].
- Projecting fascia with a tooth over each pier [seen SV, ref1, fl; teeth seen from above in sat].
- Solid end bay (u 15.4..20.1) [plan]; then the glass stair, recessed 0.55 m, dark frames,
  stone jambs [seen ref1, SV]; the stair's stone east face [seen SV].

NW slab face: same pier/slot rhythm, 12 slots [plan F04, approx.], taller F06 windows [seen fl
east part; west part inferred].

East end: light panelled F04-F06 overhang over the CHC roof (SE and E faces) [seen SV, ref1];
stone NE core with a full-height glass strip rising into P1 [seen fl]; P1 stone with a dark
louvred plant panel at its SW corner [seen ref1, SV].

West core: full-height glazed stair on the SE face, light frames [seen SV]; W and NW faces
cream precast [inferred; CHE hides most of the W face]. Vestibule glazed NW front [inferred].

Roof: gravel, white coping [sat]; long glazed strip with cross frames SE of the slab centre
line, u -13..16.5 [sat]; P1 roof gravel [inferred].

## Entrances

OSM `entrance` nodes (data/osm_paths.json, ODbL) within ~3 m of the walls; ent_SE is [seen sv 2026-07] (sv_stair_a, sv_stair_door_zoom); ent_NW and ent_NE have no photo (no Street View/Mapillary/Commons coverage), so they stay [inferred]; modelled with `ak.entrance`.

- `ent_NW`: F01 vestibule NW front, node (-24.8, -3.2) `entrance=yes`. Position [inferred] (node lies on the core line), 2 leaves + sidelights + transom, silver frames, cream piers [inferred].
- `ent_SE`: east glass stair SE face, node (22.8, 4.8) `access=permissive door=hinged level=0`. Position [inferred]; look [seen sv 2026-07]: 3 leaves (single + pair), silver/grey frames, sidelights both sides, 3-pane transom, flat grey lintel, brown stone jamb, low black rails both sides, stair glazing silver/grey framed. Sloped paved landing and rail run lengths [inferred]; door sill at z 0, ground plane hides the drop. Slab SE face: no door in the photos, none modelled [seen sv 2026-07 se_mid]. Window rhythm ~3 m, 2-pane slot windows, basement grille windows, beige piers [seen sv 2026-07 se_mid].
- `ent_NE`: NE F01 bump NW face, node (15.3, 18.4) `access=permissive door=hinged level=0`. Single leaf, stone surround [inferred].

## Sibling boundaries

- CHE (W): CHD west face at u -25.65, 5 cm short of the CHE wall (u -25.7) [plan].
- CHC (NE): CHD east line (24.66, -7.1) -> (24.30, 7.65) stays 5+ cm inside the shared line;
  the overhang walls start at 13.02 m, 2 cm above the CHC roof (13.0; LiDAR ~13.1), with no
  soffit face, so no slit shows between them. LiDAR puts the P1/overhang edges ~1.8 m further E and
  S than the plan, but CHC's own SE/NE faces read 1-2.5 m outward too (blur, lean): plan kept. CHC's white penthouse (~18.3 m) stands SE of the overhang, not under it.
- RT link touches CHE/CHF, not CHD. No CHF/CHG link meets a CHD wall.

## Cameras and comparisons

- ref1_jgcab: local scipy fit (13 points: CHC SE-face columns + P1 top corners + slab fascia
  corner), rms 3.3 px; `mk.fit_camera` on the coplanar CHC points alone placed the camera too far
  SW. `renders/cmp_ref1_jgcab.jpg`.
- sv_se, sv_east (view only, `renders/view_only/`): `ak.sv_cam` from the pano URLs; the east
  pano's yaw is off by ~11 deg (heading 289 instead of 300 in the URL).
- vo_top vs the Esri crop: footprint, P1 and roof strip line up; satellite lean shifts the roof
  a few metres NE.

## Known gaps

- Panel joints, the pier chamfers and door hardware beyond ak.entrance is not modelled.
- NW slot positions are approximate; the west core's W/NW faces and the vestibule are inferred.
- The overhang base depends on CHC's roof height (13.0); recheck if CHC's roof moves.
