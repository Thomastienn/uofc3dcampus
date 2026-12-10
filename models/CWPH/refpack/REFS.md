# CWPH reference pack

Cal Wenzel Precision Health Building, University of Calgary Foothills campus, 3280 Hospital Drive
NW. Formerly the Teaching, Research and Wellness Building (TRW, building no. 50); renamed in 2022.
Eight-storey glass office/research slab (G1 + levels 01-07, penthouse P1, basements B1-B3). The
Health Research Innovation Centre (HRIC) stands ~20 m east and is joined to CWPH by a one-storey
link at G1.

Marks used below: **[seen]** = visible in a listed photo. **[plan]** = read from the floor plans
in `plans/`. **[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/487856209
(51.0663967, -114.1361285). `build.py` also uses a slab frame for the roof boxes: s along the
E face (63.3 deg from east, toward NNE), t across toward ESE, origin at the middle of the S end.

## Photos

Committable (`../refs/`, see `../refs/SOURCES.md`):

| File | Licence | Face / viewpoint | Features |
|---|---|---|---|
| ref1_qyd.jpg | CC BY-SA 3.0 | W face, very far (Cougar Ridge, ~5 km due W) | Whole W face: dark tinted glass bands, light floor caps, ground colonnade, level-02 recess with columns over roughly the middle third, thin roof canopy, light roof boxes; S end edge light (white panel). 8 bands. Camera fitted (4 corners, rms 2 px) |
| ref2_egibber.jpg | CC BY-SA 4.0 | Upper storeys, one corner, from below | Blue-green glass, light horizontal cap at each floor, thin white roof slab overhanging ~1 m with dark soffit, sign on the canopy fascia. No camera fit: crop shows no ground or second corner to anchor 6 points |

View only (`../refs/view_only/`, gitignored):

| File | Face / viewpoint | Features |
|---|---|---|
| vo_ucalgary_fac_hero.jpg | W face from SW, ground | Ground colonnade (round white columns, recessed glazing, small canopy), level 01 flush glass, level 02 recessed behind columns over the middle of the face, levels 03-07 flush; teal glass with light caps; 8 storeys |
| vo_ucalgary_cwph_hero.jpg | W face, frontal, ground | Same as above; band heights about equal per storey |
| vo_hunterdouglas_4721003790.jpg | W face + S end from SW (fisheye) | Colonnade wraps the S end; S end is glass on its W third, white solid panel with a vertical slot on the rest |
| vo_esri_aerial_z18.jpg | Roof (aerial, slightly from W) | Flat roof; mechanical boxes along the E half: two ~26 m bars plus a wider middle box; slab ~82 x 29 m, W face gently bowed |
| vo_ucalgary_informatics.jpg | Interior, level near top | Floor-to-ceiling glass, round concrete columns |

Coverage per face:

| Face | Committable | View only |
|---|---|---|
| W | 2 (ref1, ref2 probably) | 3 |
| S end | 1 (ref1, edge only) | 1 |
| N end | 0 | 0 |
| E | 0 | 0 |
| Roof | 0 | 1 (aerial) |

Searched: Commons (full-text, Category:Foothills Medical Centre, geosearch 700 m), web search
for TRW / CWPH / Foothills campus, UCalgary facilities and CWPH pages, other buildings'
SOURCES.md (HRIC lists the Qyd photo and the Hunter Douglas photo). No Daderot set covers
Foothills campus. Openverse skipped (bot check), Flickr API not used.

## Plans

All floors are `raster_only` (no polygons, no IoU). The plan rasters fitted onto OSM line up
with the OSM ring on G1, 05 and 07 (same footprint on every floor, no setbacks) [plan]. The G1
plan shows the east corridor (GE002) running out to HRIC, which matches the OSM stub [plan].
No placement correction applied.

## Massing

| Item | Value | Mark |
|---|---|---|
| Footprint | OSM ring without the east link stub; ~82 x 29 m, W face bowed ~1.7 m | [plan] |
| Storeys | G1 + 01-07 = 8 above ground | [seen] (ref1, fac_hero) [plan] |
| G1 height | 4.8 m (old build 5.0) | [inferred] |
| 01-07 height | 3.94 m each, underside of roof canopy 32.4 m (old build 4.2 m / 34.4 m) | [lidar] total, split [inferred] from band ratios |
| Roof canopy | top 33.1 m [lidar]; 0.7 m white slab, 1.2 m overhang all round, dark soffit | [seen] ref2; all-round overhang [inferred] |
| Roof boxes | boxes on the E half (s 10-72), top 36.7 m, 3.6 m above the canopy (old build 4.5 m) | [seen] aerial plan; [lidar] height; cladding [inferred] |
| Link to HRIC | G1 only, 4.5 m, glazed, modelled to the stub midpoint | [plan]; materials [inferred] |
| Ground | flat on all sides, no exposed basement | [seen] W; E [inferred] |

## Faces

| Face | Treatment | Mark |
|---|---|---|
| W (bowed long face) | `curtain_green` tinted teal, light caps at floor lines; G1 inset 2.5 m behind white columns; level 02 recessed 1.5 m with columns from 19 to 52 m north of the SW corner | [seen] |
| S end | W segment glass, E segment `panel_white`; colonnade | [seen] (Hunter Douglas view-only, ref1 edge) |
| N end | mirrored from the S end: W segment glass, E segment `panel_white` | [inferred] |
| E (toward HRIC) | same glass curtain wall and colonnade as the W face, no recess | [inferred] |

## LiDAR (NRCan HRDEM 2020, `lidar_heights.py CWPH`, view-only output)

Footprint 2352 m2, top 40.8 m (99th pct 38.6, a mast or equipment), roof deck 33.0-33.3 m, rooftop
boxes 36.6-37.0 m (one 38.5 m spot), east link stub 12.5-13.4 m above datum (higher than the 4.5 m
link guessed before; kept at 4.5 m [inferred], the strip may include trees or the HRIC podium).
Datum = 10th percentile of the ground outside the walls; z = 0 taken as that datum. The old build
(roof 35.1, boxes 39.6) was about 2 m too high [lidar].

## Entrances

| OSM | Where | Look |
|---|---|---|
| entrance=main, door=hinged, level=0, wheelchair=yes, access=permissive, node at x -13.6 y 5.7 (`osm_doors.py`; Overpass node id not looked up, offline) | W face, at the bend between the two W segments, FP edge 8 u 0.5-4.5 on the inset G1 glazing [seen: OSM node] | [inferred]: 2 hinged leaves, storefront transom, small white canopy with one column, 2.3 m deep, opener post. Colonnade, recessed glazing and small canopy seen in view-only fac_hero [seen]; door count and size [inferred] |

Camera `ent_W` (eye level, 12 m out). Before/after: `renders/cmp_ent_W_before_after.jpg` (old
modelkit model | new). View-only refs were not available in this worktree; their notes above come
from the earlier REFS and were not re-checked.

## Remodel notes

G1 glazing is `cf_glass_green` set back 2.5 m behind white columns (about every 8.4 m, [seen W, S;
inferred N, E]). Level-02 recess (19-52 m from SW, 1.5 m deep) with white columns [seen]. End walls:
east half white panel (`cf_trim_white`) with one vertical slot [seen S, N inferred]. Link to HRIC
modelled as a `cf_glass_green` block. Materials: glass_green, mullion_silver, metal_silver,
trim_white, trim_dark (soffit), rooftop_mech (roof, boxes).

## Photo pass (SHOTS.md, 2026-12-10)

- Colonnade (G1) and level-02 columns now round, 8-sided, r 0.28 m (was 0.6 m boxes) [seen uc_hero, view-only].
- Still [inferred] (no photo shows it; no Street View or Mapillary coverage at the entrance): door count, leaf width, frame colour,
  transom, steps/ramp, opener post of the main entrance; the long thin canopy over the middle third of
  the W colonnade is [seen uc_hero] but its extent relative to the entrance is unknown, so only the
  2.3 m door canopy is modelled; N, S-end detail, E face, other entrances (none in OSM).
- Upper floors: ~1.5 m panes, silver floor caps, blue-green glass, white roof fascia with dark soffit match uc_hero and
  commons_trw_signage [seen commons ref2_egibber]; compared visually, not numerically.
- Street View: no imagery, so no ak.sv_cam view was set.
