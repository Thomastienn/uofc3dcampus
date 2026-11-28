# URC reference pack

University Research Centre (URC), University Innovation Quarter (ex Research Park), University
of Calgary. Identified as the former **Esso / Imperial Oil Research Centre**, built by CANA in 1990:
office wing and lab wing joined by full-height covered atria. The identification rests on the
matching footprint, three to four glazed atrium roofs, the red portal frames on both end walls
(Esri imagery) and the stepped N face (CANA photo). No source names the building "URC" outright.

Marks: **[seen]** = visible in a listed photo or the aerial. **[plan]** = read from the floor
plans in `plans/`. **[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/23647430
(51.0849647, -114.1359765). z = 0 is the floor of storey 01.

## Photos

No committable photo exists that we could find (see `../refs/SOURCES.md`). View only:

| File | Source | Licence | Face / viewpoint | Features |
|---|---|---|---|---|
| vo_cana_15-0001.jpg | CANA, Esso Research Centre page | All rights reserved | N face plus the W end, from NNW across the parking lot, ~150 m, 1990 | 4 storeys; white precast panels; 3 ribbon-window storeys and a top storey of large square windows; N face stepped in 4 segments; glazed entrance tower with 3 low red portal arches; tall red portal frame on the W end |
| vo_cana_14-0001.jpg | same | All rights reserved | Interior atrium | Full-height atrium, white balconies, glazed roof |
| vo_esri_sat.jpg | Esri World Imagery z18 | All rights reserved | Roof, near-nadir (slight lean to N) | Roof layout, glazed atrium roofs, roof plant, red frames at W (y ~32-41) and E (y ~14-23) ends, 1-storey S annex with solar panels and plant, SW shed |

## Plans and placement

- extract_plans: footprint/OSM IoU 0.884 (F02-F04), F01 outline/OSM 0.889. OK.
- The plan sheets are stretched about 7 % in y against OSM and Esri: plan N edge +3 m,
  S edge -2 to -4 m. OSM rules the footprint. Plan-only features are mapped with
  y_osm = 0.9365 * y_plan + 0.52 (fit on the overall N/S extents). Residual up to ~2 m.
- B1 outline is shifted/odd vs OSM (IoU 0.631); basement only, not used.

## Massing

| Item | Value | Mark |
|---|---|---|
| Main block | OSM ring minus S annex and SW shed, 4 storeys | [plan] F02-F04 + [seen] |
| Storey height | 4.2 m, roof 16.8 m, parapet 1.2 m (top 18.0 m) | [inferred] (lab building; photo fit inconclusive) |
| N face | 4 segments stepping S going E: y 51 (x -51..-21), 45.8 (-21..20.6), 38.9 (20.6..44.5), 33.4 (44.5..68) | [seen] photo + OSM |
| Entrance tower | glazed, x 9.4..14, y 44..49.5, to 18.8 m | [plan] F02 bump + [seen] aerial, photo |
| Red entrance arches | 3 low red portals in front of the entrance; modelled as one 2-post frame | [seen], simplified |
| W red portal | full-height red frame round a glazed stair slot, y 29..38 | [seen] photo + aerial; plan notch |
| E red portal | same, y 11..20 | [seen] aerial only; face [inferred] |
| Atrium roofs | 4 glazed strips 0.8 m above roof | [seen] aerial, inside [plan] voids |
| Roof plant | 5 boxes, 1.8-2.5 m | [seen] aerial, heights [inferred] |
| S annex | 1 storey, 5.0 m + 0.8 m parapet | [plan] F01 only; height [inferred] |
| SW shed | 1 storey, 4.5 m | OSM + aerial; height and cladding [inferred] |

## Facades

- N face, W end: white precast, storeys 1-3 `ribbon_window`, storey 4 `precast_punched_40`,
  white parapet [seen].
- S, E faces and the W face S of the portal: same treatment [inferred]. The lab-side S face may
  have fewer windows.
- S annex walls: `ribbon_window` [inferred]; shed: grey precast [inferred].
- Not modelled: chamfered parapet corners and the white stair piers that rise above the
  parapet at segment joins [seen], the flagpoles.
