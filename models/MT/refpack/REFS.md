# MT reference pack

MacKimmie Tower, University of Calgary (420 Campus Lane NW). 1972 concrete library tower,
deep-retrofitted 2017-2019 by DIALOG (climate engineer Transsolar, facade engineer Knippers
Helbig, contractor Bird): structure kept, roof removed and two floors added (14 + 2 = 16),
re-clad in a double-skin facade (outer skin of pleated blue glass panels ~1.2 m in front of the
inner window wall), PV on the roof. Net-zero-carbon certified. Part of the MacKimmie Complex
with Hunter Student Commons (HNSC, opened 2022), whose SSE wing abuts the tower's NW face.

Marks: **[seen]** = visible in a listed photo, **[plan]** = read from the floor plans,
**[data]** = City of Calgary 3D Buildings, **[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/4973052
(51.0774957, -114.1289058). z = 0 = F01 floor, taken as ~1108.7 m.

## Photos

No committable photo (see `../refs/SOURCES.md`). All photos are view-only.

| File | Face / viewpoint | Features |
|---|---|---|
| vo_fac_hero_048.jpg | from the E plaza, ~90 m: NE face, SE face raking at left, HNSC behind right | recessed dark ground storey with light posts; blue pleated glass skin to the top, white panel edges in a diagonal stagger; rounded vertical corners; corners round off near the top |
| vo_kh_142621.jpg | from the ENE, ~170 m, long lens | full height; top silhouette higher at the E corner, curving down toward the N corner |
| vo_uc_spring2023_037.jpg | from the ENE lawn behind HNSC | same top silhouette |
| vo_uc_spring2023_010.jpg | HNSC entrance plaza, N corner low | ground storey recessed behind posts, skin starts above it |
| vo_esri_roof.jpg | roof, oblique satellite | rounded-square rim (skin parapet), PV arrays over most of the roof, white penthouse ~6 x 16 m long along the NE/SW faces, near the centre |
| others in SOURCES.md | skin close-ups, construction, renderings | pleated panels, 16 floors |

Coverage: NE face 3+ views [seen]; SE face 1 raking view [seen]; N corner low part [seen];
roof [seen, satellite]. **SW face and NW face above HNSC: no photo [inferred]** (same skin assumed).

## Plans

`extract_plans.py` found no vector outlines: all 17 sheets (B1, 01-16) are `raster_only`,
fitted onto OSM by the layout (status `placed`, residual 0.04 m). Read by eye:

| Level | Reading |
|---|---|
| B1 | full footprint, matches OSM; grade line drawn along the SE side [plan] |
| 01 | enclosure on the OSM line, posts 2-4 m outside it [plan]; modelled as glazing 1.5 m behind the skin line with posts in the gap [seen] |
| 02-13 | skin ring ~1 m outside the OSM ring, small corner radii [plan] |
| 15 | corners chamfered ~5 m [plan] |
| 16 | roof: rounded rim (corner radius ~6-8 m), ring of posts, central core box [plan] |

Placement: plans 02-16 match OSM within ~1 m; no correction applied.

## Massing summary (build.py)

- **Footprint** [plan, OSM]: rounded square fitted to OSM way/4973052 in the tower axes
  (29.8 deg): 40.0 x 39.7 m, corner radius 3.5 m up to z 48.
- **Storeys**: F01 0-5.0 m, recessed 1.5 m, grey glass, 5 posts per face [seen];
  F02-F16 15 x 4.07 m of blue glass skin [seen, storey height inferred from the total].
- **Height** [data]: City rooftop 1177.4 m - F01 ~1108.7 m = 68.7 m = top of skin parapet;
  roof slab 66.0 [inferred].
- **Top**: corner radius grows to 10 m at the top (quadratic from z 48) [plan F15/F16, seen].
- **Roof** [seen, satellite]: membrane, skin parapet 2.7 m with a 1.2 m cavity cap, PV field
  (dark plate 0.6 m) 3.5 m in from the rim, white penthouse 16 x 6.5 x 2.5 m.
- **HNSC junction** [OSM, models/HNSC]: the NW-face skin between u -10.4 and 11.9 starts at
  z 20.5 (HNSC wing parapet top), so the two models do not share coplanar walls.

## Open questions

- **Top silhouette**: the long-lens ENE photo (vo_kh_142621) shows the top edge ~16 m lower
  at the N corner than at the E corner, curving down. That could be a crown sloping toward
  the NW. The F15/F16 plans show full floor plates, and the satellite shows a flat PV roof, so
  the model keeps a flat top with larger corner rounding. Check with a photo from the W or SW.
- **Ground**: City ground elevations run 1104.5-1109.0 m. The low point is near the N corner
  by the HNSC wing (sunken area or entrance), so no basement storey is exposed in the model.
  This is inferred and not checked on site.
- The diagonal tint stagger only hints at the pleated panels. Geometry pleats would cost
  ~6 000 triangles, so they are not modelled.
