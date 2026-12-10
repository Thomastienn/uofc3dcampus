# MT reference pack

MacKimmie Tower, University of Calgary (420 Campus Lane NW). 1972 concrete library tower,
deep-retrofitted 2017-2019 by DIALOG (climate engineer Transsolar, facade engineer Knippers
Helbig, contractor Bird): structure kept, two floors added (16 storeys), re-clad in a double
skin whose outer layer is pleated blue glass ~1.2 m in front of the inner window wall, PV on the
roof. Net-zero-carbon certified. Part of the MacKimmie Complex with Hunter Student Commons (HNSC,
2022), whose SSE wing abuts the tower's NW face. No renovation since 2019 was found; the July 2026
Street View panoramas show the same skin.

Marks: **[seen]** = visible in a listed photo or panorama, **[lidar]** = NRCan HRDEM 1 m (2020),
**[sat]** = Esri World Imagery, **[plan]** = UCalgary floor plans, **[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/4973052
(51.0774957, -114.1289058). Tower axes rotated 29.8 deg (u along the NW/SE faces, v across).
z = 0 = LiDAR datum (1106.44 m) + 2.0 m = 1108.44 m, the ground on the E, S and W sides.

## Sources (dates)

| Source | Date | Shows |
|---|---|---|
| Street View `svC` (UC Geospatial pano 51.0763055,-114.1279817, h 330, vfov 45) | Jul 2026 | SE face head-on from the SSE, ~150 m; upper 2/3 above a brick building |
| Street View `svA` (pano 51.0786229,-114.1280758, h 190, vfov 75) | Jul 2026 | NE face and N corner from the NNE, HNSC in front |
| Street View `svN`, `svSE` | Jul 2026 / Sep 2026 | from the NW behind HNSC; SE corner top over a brick building |
| UCalgary hero photo (`vo_fac_hero_048`) | May 2023 | NE + SE faces from the E plaza, ground storey |
| Knippers Helbig `142621`, `142631` | ~2019 | long lens from the ENE (top silhouette); corner close-up (pleat geometry) |
| NRCan HRDEM DSM/DTM | 2020 | every height; a construction crane (HNSC) covers the W corner |
| Esri World Imagery z19/z20 | undated (post-2022, HNSC built) | roof: rim PV ring, walkway, PV field, white penthouse |

Street View worked through `agent-browser` (Google Maps `map_action=pano`); campus coverage is
UC Geospatial walking panoramas, none on the E plaza or the SW side.

## Massing

| Item | Value | Mark |
|---|---|---|
| Footprint | rounded square 40.0 x 39.7 m on OSM way/4973052, corner radius 3.5 m | [plan, OSM] |
| Ground storey F01 | 0-5.0 m, dark glazing 1.5 m behind the skin line, 5 posts per face | [seen hero]; height [inferred] |
| Skin rows | 15 x 3.9 m (F02-F16, 5.0-63.5) + parapet row to 65.8 | storey height [inferred from the total] |
| Skin top (rim) | 65.8 | [lidar 65.5-65.9 on all sides] |
| Roof deck / walkway | 63.6 | [lidar 63.3-64.0] |
| PV field | 66.9-67.3, u -11..15.5, v -16..9.5, on posts | [lidar 67.3, sat]; posts [inferred] |
| Penthouse | 5 x 15 m (u 1..6, v -10.5..4.5), top 69.0, white | [lidar 69.0, sat] |
| NW bulkhead | u 0.5..9.5, v 11..14, top 68.4 | [lidar]; use [inferred] |
| Top corner radii | grow from z 40 to: E 4.5, N 9, S 9, W 4.5 m | N/S/E [lidar], N [seen KH 142621], W [inferred] |

## Facades

- **All faces**: the same skin [seen NE, SE, N corner; SW and the NW above HNSC inferred]. Each
  storey: ~92 panels round the tower (~1.67 m), each kinked out ~0.5 m to a point on its centre
  line; alternate panels kink at the storey line or 0.85 m higher, so the light kink undersides
  read as a staggered double row of white marks per storey [seen svC]. Panel pitch and kink
  stagger measured on svC at ~0.15 m/px (approximate).
- **Ground storey**: dark recessed glazing with mullions and a transom, light posts on the skin
  line, skin soffit above [seen hero]. Ground drops ~3 m at the N corner (HNSC entrance plaza)
  [lidar]; the model keeps a flat base at z 0 [inferred simplification].
- **NW face / HNSC**: HNSC's wing covers u -10.4..11.9 up to 20.5 m (models/HNSC). The skin starts
  at 20.6 there; a dark recessed wall 1.6 m behind the skin line fills the gap [inferred].
- **Roof**: skin parapet with a 1.2 m silver cap carrying a ring of tilted PV modules [sat],
  grey deck/walkway, raised dark PV field, white penthouse with louvre bands (bands [inferred]).

## Known gaps

- The pleat is simplified: real panels are storey-high diamonds with silver frames; the model
  uses one kink per panel and no frames.
- W corner top radius and the NW bulkhead are uncertain (crane in the 2020 LiDAR).
- No free-licence photo exists of the re-clad tower (see `../refs/SOURCES.md`).
- Plans (`plans/`, all `raster_only`, placed on OSM) only confirm the footprint and 16 floors.

## Entrances (ak.entrance)

Photos: Street View Sep 2026 `sv_S_zoom`, `sv_S_door` (view-only, pano 51.0770279,-114.1288399); the NE face has no outdoor pano
and the N and E panos show HNSC / a neighbouring low building, so nothing there is seen.

| Item | Mark |
|---|---|
| SE door bay (`se_entrance`): between the first two piers from the S corner, near OSM node (7.0, -34.2) entrance=yes (1.8 m off) | [seen sv Sep 2026] |
| 3 low grey steps up, no rail, dark glazed double door with dark frame, glazing set back behind the pier line | [seen sv Sep 2026] |
| Door floor 0.45 m above the plaza, leaf 0.95 m, transom height 4.4 m, step depth 0.3 m | [inferred] (door/leaf count not clearly visible) |
| Piers ~1 m square, pitch ~3.6 m (8 bays per face, was 0.7 m x 5), mid grey | [seen sv Sep 2026]; piers on the other faces [inferred] from the SE/SW rhythm |
| Ground glazing dark, recessed behind the pier line, skin soffit above | [seen sv Sep 2026] |
| Skin: pleated glass with white flaps in a diamond rhythm, teal/grey-green (tinted) | [seen sv Sep 2026] colour approximate: real glass reflects sky |
| NE main entrance (`ne_entrance`): 2 leaves, sidelights, transom, covered walk | [inferred]: no photo; position and look unverified |
| OSM nodes (-6.5, 35.5), (45.9, -18.5), (-27.0, 24.9) main (HNSC) | not on the tower, not modelled |

Review: `renders/cmp_ent_SE_after_before.jpg` is after | before (before: continuous glazing, no door); `cmp_ent_NE_after_before.jpg` is the
earlier NE pair. Street View cameras `vo_S_door` (URL heading), `vo_S_zoom` are view-only (`renders/view_only/`); the true eye position
differs from the pano point (the viewer snapped), so the match is by eye. Old Commons photos (2007, 2013) are the pre-re-clad tower, not
used for the current look.
