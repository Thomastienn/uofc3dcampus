# HNSC reference pack

Hunter Student Commons, University of Calgary (460 Campus Lane NW). New 4-storey building of
glass, concrete and steel on the site of the 1963 MacKimmie Block (demolished summer 2020);
opened fall 2022. Architect DIALOG, structure Entuitive, contractor Stuart Olson. Part of the
net-zero-carbon MacKimmie Complex with MacKimmie Tower (MT), which it adjoins to the SSE.
Facade: glass curtain wall with vertical fritted PV panels, an open steel trellis frame over
the roof, three tilted skylight drums ("vessels") over the atrium.

Marks: **[seen]** = visible in a listed photo, **[plan]** = read from the floor plans,
**[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/990521865
(51.0779584, -114.1291821).

## Photos

No committable photo exists (see `../refs/SOURCES.md`). View-only photos in `../refs/view_only/`:

| File | Face / viewpoint | Features |
|---|---|---|
| vo_uc_spring2023_037.jpg | ENE short face, from the E lawn by the Prairie Chicken sculpture; SE face raking at left, MT behind | 4 storeys: beige opaque ground storey with "Hunter Student Commons" sign, 3 glass storeys, light metal top band, steel trellis frame overhanging the roof edge, inclined strut at the S corner |
| vo_uc_dsc06347.jpg | A long face, from the lawn, ~40 m. Which long face is not certain | White panelled ground storey, glass with checker of PV panels above, angled glazed entrance pod at right end, trellis above |
| vo_uc_220914_043.jpg | A-frame glazed entrance, close; face not certain | Triangular glazed gable ~2 storeys tall, low glass volume at left |
| vo_uc_spring2023_010.jpg | Entrance plaza between MT (left) and HNSC (right) | Glazed link with a cantilevered box |
| vo_esri_sat.jpg | Roof, satellite | Trellis grid over the whole bar, three round skylight drums near the SE edge, plain white roof on the SSE wing |

Coverage per face: ENE end 1 view-only, one long face 1-2 view-only, roof 1 (satellite).
WSW end, the SSE wing faces and the NW face: 0 photos.

## Plans

`data/HNSC.json` holds the UCalgary wayfinding plans for floors 1-4 (2022) as raster images
only (no floor-outline vectors), and `data/layout.json` has no placement for them, so
`extract_plans.py` produced only `plans/osm.png` and `outlines.json` (OSM footprint). Read by
eye, the four plans show the same T shape on every floor: a bar with a wing off its long side
near one end, and small angled pods on the other long face. This matches the OSM ring
(bar ~84 x 31 m, wing ~31 x 22 m, notches on the NW face). [plan]

## Massing

| Item | Value | Mark |
|---|---|---|
| Footprint | OSM ring as-is, all floors (plans show the same outline on floors 1-4) | [plan] |
| Storeys | 4 (plans 1-4; photo) | [seen] |
| Ground storey | 5.2 m (photo proportion: ground band ~1.1 x an upper storey) | [seen], height [inferred] |
| Storeys 2-4 | 4.7 m each; roof at 19.3 m | [inferred] from photo proportion (face height ~0.7 x 30.5 m width) |
| Parapet | 1.2 m, light metal | [seen] |
| Roof trellis | frame 1.2 m beyond the bar walls, top at 23.0 m, 7 cross beams, corner posts. Real frame is a fine grid and looks inclined; modelled flat | [seen] (sat + photo), height [inferred] |
| Skylight drums | 3, r 3 m, 2.5 m tall, at (18, 1), (26, 6.4), (37.6, 12.4) | [seen] sat |
| SSE wing | same height as the bar, plain roof | [plan] + sat; height [inferred] |
| A-frame entrance | on the bar's SE face, 9 m from the ENE end, 9 m wide, apex 11 m | [seen] shape, placement [inferred] |
| Basement | none exposed; site is flat | [inferred] |

## Materials

| Item | Tile | Mark |
|---|---|---|
| Ground storey | `panel_white` tinted beige (0.86, 0.84, 0.79) | [seen] on ENE end and one long face; other faces [inferred] |
| Storeys 2-4 | `glass_pale`, 25 % of 3.5 m bays `curtain_grey` for the PV frit checker | [seen]; WSW end, wing and NW face [inferred] |
| Parapet, trellis, drums | `metal_light`; drum tops `glass_black` | [seen] |
| Roof | `roof_membrane` | [seen] sat |

## Warnings

- Esri imagery suggests the bar's WSW end (~10 m) may be lower or differently built than the
  rest (dark roof there, a low glass volume beside the A-frame in vo_uc_220914_043). The plans
  show the bar full length on every floor, so it is modelled at full height. [inferred]
- No camera fit was possible (no committable photo). `VO_CAMERAS` holds one guessed view for a
  view-only check (`renders/view_only/`).
