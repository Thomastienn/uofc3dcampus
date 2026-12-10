# ICT reference pack

Information and Communications Technology building (ICT), University of Calgary, completed
about 2002. Design team per UCalgary facilities: Stantec Architecture, HOK, Barry Johns
Architecture, BRZ Partnership. A 7-storey tower with long W and E curtain-wall faces and stepped
(sawtooth) N and S ends in silver aluminium panels with glass bays. A 2-storey glazed W wing and
a 1-storey E lecture wedge in tan block sit against it. No renovation of the exterior found up
to the Jun 2026 Street View.

Marks: **[seen]** visible in a listed photo, **[plan]** UCalgary floor plans (`plans/`),
**[lidar]** NRCan HRDEM 2020, **[sat]** Esri z19 imagery, **[inferred]** deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/1174102420
(51.0801868, -114.13032). z = 0 is the F01 floor = LiDAR datum (1111.11 m asl) + 1.5 m, the
ground level on the N, S and W sides. The E side ground is about 1.5 m lower.

## Sources and dates

| Source | Date | Covers |
|---|---|---|
| d138, d139, d155, d157 (Daderot, CC0) | about 2014 | S end, SW corner, W face |
| badger (CC BY 2.0) | winter 2015 | E face over the E wedge |
| Street View W pano (view only) | Jun 2026 | W face, W colonnade entrance, W wing glazing |
| Street View SE pano (view only) | Jun 2026 | S end bays, E face louvres, E wedge block |
| Esri z19 (view only) | recent, undated | roofs |
| NRCan HRDEM LiDAR | 2020 | all heights |

Both 2026 panos are user photospheres (UC Geospatial): the SE one's north is about 23 degrees
off, so its headings in `build.py` were re-solved from the tower's SE corner. Pano-API probes
on the N, NE and S sides found no imagery: no Street View for the N end.

Coverage: W 1 photo + 2026 SV. E 1 photo + 2026 SV. S 3 photos + 2026 SV. N none (d157 shows
an end, not certain which). Roof: satellite and LiDAR only.

## Massing

| Part | Outline | Heights (z) | Mark |
|---|---|---|---|
| Tower F01-F07 | 37 x 67 m, stepped N and S ends | F01 4.6, F02-F07 4.5 each, roof 31.6, parapet 32.3 | [plan] storeys, [lidar] roof 33.1 above datum; storey split [inferred] |
| Penthouse spine + stair cores (P1) | x -8.2..1.2 full length + N/S cores | 32.3-37.5 | [plan], [lidar] 38.9-39.0 |
| SW shaft (P1) | x -21.6..-15.7, y -23.3..-14.1 | to 36.3 | [plan], [lidar] 37.8 |
| Solar chimneys | about 5 x 4.4 m at (-11.3, -27.5); 4 x 7 m at (-4, 24) | to 40.8 / 42.0 | [lidar] 42.3 / 43.6; glass top [seen d138]; size [inferred] |
| W wing | OSM | roof 11.4, parapet 12.0 | [lidar] 12.9 |
| E wedge | OSM | -1.6 to 7.0, parapet 7.6 | [lidar] 8.5, E ground 0.0 |
| E annex tip | x 54-63 | -1.6 to 3.5 | [lidar] about 5 |

Storey count: 7 [plan F01-F07]. badger shows 6 window rows above the wedge roof, which fits.
d155 seems to show 7 rows above the W colonnade. The curtain wall has two light bands per storey
(spandrel and light shelf), which may read as extra rows. Kept at 7.

## Faces

- **W face** (x -22.1): curtain wall, pale green vision glass, blue-grey spandrel panels at each
  slab, white light-shelf band, wide silver mullion caps every 1.5 m, an opaque silver panel in
  every 3rd module (md/hi; same on the E face) [seen d155, badger, SV 2026], small red-framed operable
  vents (not modelled) [seen d155, SV 2026]. F01 colonnade y -14.3..5.9, glazing set back 1.2 m,
  4 silver columns, entrance doors [plan, seen SV 2026]. Parapet band at the top [seen].
- **E face** (x 15): same grid plus deep horizontal sunshade louvres at each floor [seen SV 2026].
  SE 4 m silver strip with one column of windows [seen badger]. F01 north of the wedge set back
  1.0 m [plan]; its look [inferred].
- **N and S ends**: silver aluminium panel walls [seen]. Glass bays (green glass, dark band at
  each floor) from F02 to just above the roof at each step [seen d138/d139/d155, SV]. They are
  modelled as triangular bays filling the re-entrant corners, with a diagonal facet. The plans
  draw square steps, so the bay plan shape is [inferred]. N end mirrors the S end [inferred].
- **Stair cores** (N and S): glazed full height with mullions [seen d155 S core]; N [inferred].
- **W wing**: S diagonal face is a 2-storey glass curtain wall with a silver band at F02 [seen SV
  2026]. Other faces silver panels, no windows [inferred: no photo].
- **E wedge**: grey-tan split-face block with a silver metal fascia [seen d139, badger, SV 2026].
  Glazed N diagonal face [sat: glazed strip; seen in no photo, so the curtain wall is inferred].
- **Roofs**: tan-grey gravel/membrane [sat]. Rooftop units [inferred positions].

## Known gaps

- The wedge's fan-shaped raised theatre roof and curved fascia (badger, sat) are flat here.
- The glazed strip along the wedge's N edge may be a sloped skylight rather than a wall.
- N end and the W wing's N face: no photos.
- Tower F01 detail on the S end (B1 at the S end) not modelled.
- Red-framed operable vents on the long faces not modelled.

## Plans

`extract_plans.py ICT`: plan footprint vs OSM IoU 0.98 on every level, so placement is good.
Floors F01-F07, P1 (penthouse) and B1 (S end only, below z 0, not modelled).

## Entrances (ak.entrance)

OSM entrance nodes within 30 m of the footprint (`data/osm_paths.json`; local x, y from the model origin).
Positions are [seen] in OSM. Looks from Street View Jul 2026 (view-only, `refs/view_only/SHOTS.md`) and
Commons. Cameras `ent_<face>`; before/after `renders/cmp_ent_{W,N}_after_before.jpg` (after | before).
Street View checks (view-only, not committed): `renders/view_only/cmp_sv_W.jpg`, `cmp_sv_N.jpg`
(render | photo, cameras `vo_sv_W`, `vo_sv_N`).

| Door | OSM (x, y) | Model | Mark |
|---|---|---|---|
| W colonnade | -22.0, -8.0 (entrance=yes) | two double-door pairs 0.57 m apart, white frames, glazed upper leaf + solid lower panel, transom band, glazed panel between, flush, no canopy; pair centre about 2.4 m S of the node (columns block a centred pair) | look [seen sv 2026-07 sv_W_door, sv_W_zoom]; position [seen OSM], offset from node [inferred]; leaf widths [inferred] |
| N end | 12.9, 22.1 (double door, wheelchair=yes, level 0) | bay 4 m wide cut 3 m deep under the cantilevered tower (soffit 4.6 m), grey panel returns, two flat dark single leaves at the back, light fixture, no steps | look [seen sv 2026-07 sv_N_door, sv_N_zoom, commons d157]; leaf width, soffit height [inferred]; commons d139 glazed door by a round column at the annex junction unresolved |
| E annex S face | 57.5, -13.0 (entrance=yes) | glazed pair, dark reveal, in the tan stone-block wall | position [seen OSM]; look [inferred]; door not visible in sv_SE (S face shows only a vertical glass slit): unconfirmed |
| E annex N face | 57.4, -6.9 (entrance=yes) | same | position [seen OSM]; look [inferred]; no photo |

Annex wall is tan split-face stone block [seen sv_SE_a, sv_SE20], not dark. Tower faces (W, N, SE)
match the SV photos in colour, spandrel/mullion rhythm and silver panel wall; no change needed there.

Skipped: entrance=emergency nodes (-40.8, 10.8), (-42.8, 11.3), (-55.9, 22.1) on the W wing (not public).
