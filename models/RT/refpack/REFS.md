# RT reference pack

Reeve Theatre, University of Calgary, 210 University Court NW (building 28). Completed March
1981. Architect: Hugh McMillan Architect Ltd. (UCalgary facilities page). Drama department
studio theatre: a faceted theatre drum over a one-storey brick base.

Marks used below: **[seen]** = visible in a listed photo. **[plan]** = read from the floor
plans in `plans/`. **[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/25619429
(51.0762834, -114.1308586). z = 0 is the ground floor.

## Photos

See `../refs/SOURCES.md` for URLs and licences.

| File | Licence | Face / viewpoint | Used for |
|---|---|---|---|
| ../refs/ref1_qyd_aerial.jpg | CC BY 2.5 | Oblique aerial from the S, winter, before the drum was re-clad | Drum roof outline, S/W drum faces, S wing roofs; cmp `renders/cmp_ref1_qyd_aerial.jpg` |
| view_only/vo_uc_hero.jpg | All rights reserved | N entrance front from the loop road, ~70 m, autumn | Base height, fascia, entrance, drum lean and cladding; cmp `renders/view_only/cmp_hero_n.jpg` |
| view_only/vo_esri.jpg | Esri, view only | Vertical | Drum top polygon, roof hatches, base roof extent |

## Neighbours

- **Rozsa Centre (RC, modelled)** shares the whole W wall (OSM vertices (-14.7, 21.4) to
  (-19.3, -4.0)). RT builds no wall faces on that party wall; RC's walls cover it. The F01
  plan's W wing (x -25..-15, y 3..16, about 140 m2) lies inside RC's OSM footprint and is not
  modelled by RT.
- **Craigie Hall** (not modelled yet) is NE. The one-storey link (OSM way/35961860, 125 m2,
  rooms in the RT F01 plan) is cut halfway between the two buildings; RT models the 43 m2 half
  next to RT.

## Footprint and plans

- Base = OSM way/25619429 united with the link half. Plan F01 vs OSM IoU 0.846 only because
  the plan also covers the RC W wing and the whole link; the plan matches OSM elsewhere
  (centroid offset 0.5 m, 2.1 m). No correction applied: the build uses OSM.
- F02 (241 m2) and F03 (206 m2) are narrow diagonal technical galleries / control rooms inside
  the drum [plan]; they do not change the exterior. The F03 sheet sits about 4 m W and 5 m N
  of the F02 strip (centroid offset -3.8, 5.1 vs OSM); it is not used, so it is not corrected.
- City of Calgary 3D Buildings struct 1557110 polygon matches the F01 plan outline (includes
  RC W wing and the link), rooftop 1123.31 m vs ground 1108.3-1108.8 m: top about 14.5-15 m.

## Massing

| Item | Value | Mark |
|---|---|---|
| Base: one storey, flat gravel roof at 3.9 m, dark ribbed fascia to 4.3 m | brick 0-3.4 m | [seen] N; S, E, link [inferred] |
| Drum foot ring (7 sides) inside the base, vertical skirt 3.9-5.5 m | `DRUM` in build.py | [inferred] from Esri + photo |
| Drum facets lean 2.2 m inward from 5.5 m to the flat roof at 14.4 m | top ring = Esri light roof, IoU 0.88 | [seen] N/NE (photo lean), roof [seen Esri] |
| Roof hatches, 4 boxes 0.6 m | positions from Esri | [seen] |
| Total height 15.0 m (hatches) | City rooftop 14.5-15.0 m, OSM height 14.5 | [seen data] |

The 2000s Qyd aerial shows tan vertical drum walls; the current (2020) photo shows grey
ribbed metal facets leaning inward. The model follows the current photo.

## Faces

- **N (entrance)** [seen, view-only photo]: brown brick base, dark ribbed fascia, glazed lobby
  front under the "REEVE THEATRE" sign below the drum's NE corner, a glazed door bay near the NW
  end; drum N facet with a dark vertical louvre panel (not modelled).
- **S** [seen, aerial only, low detail]: S wing roofs at base height; base wall material
  [inferred] same brick and fascia.
- **E / SE** [inferred]: brick base, drum facets; hidden by trees in every photo found.
- **W**: party wall with RC; the drum above RC's roof [seen aerial].
- **Link to Craigie Hall** [inferred]: same base height and finishes.

## Materials (shared trim, tints only darken)

| Part | Tile | Tint |
|---|---|---|
| Base walls | brick_buff | (0.62, 0.50, 0.42) +- jitter |
| Fascia | dark_band | none |
| Entrance glazing | storefront | none |
| Drum walls and facets | ribbed_metal | (0.44, 0.45, 0.48) |
| Drum roof | roof_membrane | (0.82, 0.83, 0.85) |
| Base roof | roof_gravel | none |
| Hatches | metal_panel_h / metal_light | none |
