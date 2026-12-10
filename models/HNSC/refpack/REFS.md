# HNSC reference pack

Hunter Student Commons, University of Calgary (460 Campus Lane NW). New 4-storey building of
glass, concrete and steel on the site of the 1963 MacKimmie Block (demolished summer 2020);
opened October 2022. Architect DIALOG, structure Entuitive, contractor Stuart Olson. Part of the
net-zero-carbon MacKimmie Complex with MacKimmie Tower (MT), which its SSE wing adjoins.
Facade: double-skin glass curtain wall with fritted PV panels, an open steel trellis over the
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

Coverage per face: ENE end 3 photos, SE face of the bar 4, E corner (A-frame) 4, wing ENE face 1,
roof 1 (satellite). WSW end, NW face and the wing's WSW face: 0 photos.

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

## Massing

| Item | Value | Mark |
|---|---|---|
| Footprint | OSM ring as-is; matches the lean-corrected roof | [seen] sat |
| Storeys | 4 | [seen] |
| Ground storey | 5.6 m: opaque panels to 3.6 m, dark glazed band 3.6-5.6 m | [seen] 037, vstrat |
| Storeys 2-4 | 4.6 m each; roof slab 19.4 m | [seen] proportion |
| Parapet / top band | 1.1 m, light metal; wall top 20.5 m | [seen] |
| Roof trellis | one plane over the whole bar, edge-beam top 21.7 m at the WSW end to 23.5 m at the ENE end; overhang 1.2 m, 2.5 m at the ENE end; 10 cross beams, 2 purlins, corner posts. The real grid is much finer | [seen] 037, vstrat, KH, sat; heights from photo proportion |
| Skylight drums | 3, r 3 m, 2.5 m tall, at (9.9, 0.8), (18.5, 6.0), (29.9, 12.0). Real drums are tilted (elliptical from above) | [seen] sat |
| SSE wing | bar height, flat roof, no trellis | [seen] KH, 010, sat |
| Wing ENE face | glass storeys, glazed ground storey, cantilevered box 6 x 2.5 m at 5.6-13 m | [seen] 010; box position [inferred] |
| A-frame entrance | E corner cut by a triangle on each face: ground 6.5 m along each face, apex 10 m on the corner edge; white legs. Open covered porch under it (OSM covered footway way/1329938940 runs from the corner 5.8 m in to the doors); vestibule doors 6.2 m in on the corner bisector, soffit sloping from the apex to 4 m over the doors | [seen] 043, 037, vstrat; doors [plan] 1 (door line ~6 m in); porch depth [inferred] |
| Basement | none exposed; F1 at grade (doors -0.6..-1.0 m, data/floor_levels.json). The 2020 LiDAR DTM shows a 4.8 m deep pit over the bar's WSW half and the wing: that is the construction excavation (the 2020 DSM has no building, only tower-crane jibs), not today's grade | [seen] city ground elevations, [lidar] |

## Materials (archkit build, shared library)

| Item | Library material | Mark |
|---|---|---|
| Ground storey panels 0-3.6 m | `cf_precast_cream` tinted (0.92, 0.90, 0.86), joints at 1.2 and 2.4 m; SE face: row of 1.2 m windows 1.2-2.6 m | [seen] ENE end and SE face; windows [seen] vstrat; NW face, WSW end [inferred] |
| Ground clerestory 3.6-5.6 m | `cf_glass_dark`, `cf_mullion_silver` bars every ~2.5 m | [seen] 037, vstrat |
| Storeys 2-4 | `cf_glass_blue` curtain, 3.5 m bays, transoms at storey lines; PV frit bays = thin `cf_glass_dark` panels: 45 % SE face, 12 % ENE end, 25 % elsewhere (seeded random) | [seen] SE, ENE; other faces and bay size [inferred] |
| Wing | `cf_glass_clear` storefront ground storey, `cf_glass_blue` above | [seen] ENE face in 010; other wing faces [inferred] |
| Parapet, trellis, drums, A-frame legs and soffit | `cf_metal_white`; drum tops `cf_glass_dark`; A-frame glass `cf_glass_clear` | [seen] |
| Roof | `cf_roof_white` (white wing roof in sat) | [seen] sat |

7 materials in hi/md; lo merges glass_dark/clear into glass_blue and mullion/roof into metal_white (3).
The old build used `glass_pale`, `curtain_grey`, `curtain_clear`, `glass_black`, `panel_white`, `roof_membrane`.

## Entrances (OSM nodes from `osm_doors.py HNSC`; Overpass blocked, so no node ids: positions are osm_paths.json nodes)

| Camera | Door | Position (x, y) | Look | Mark |
|---|---|---|---|---|
| `ent_aframe` | A-frame porch, OSM entrance=yes, door=double, level=0, wheelchair=yes | (50.7, 16.6) | one 2-leaf door + sidelights, 3.2 m wide inside the 6 m frame, dark glass at the leg feet, 1.4 m transom bars, no steps; opener post | position [seen]; look [seen sv 2026-07] (opener post [inferred]) |
| `ent_wsw` | OSM entrance=main, door=hinged, wing WSW jog | (-7.6, -26.2) built at (-5.4, -30.1) | 2 units (4 leaves), transom row, 5 m deep canopy at 5.2 m on 2 square columns, silver frames | look [seen sv 2026-09]; position [inferred] (OSM edge is 1.9 m, lobby moved to the 4.0 m edge 4 m away; photo shows ~3 units, 2 fit); steps and stainless rails [seen sv] NOT built (model ground is flat at F1); sign above doors not built |
| `ent_wing` | door=hinged, wing ENE face | (12.8, -15.7) | door + side unit (2 leaves 0.7 m), recessed 0.4 m under a 2.8 m silver overhang (flat; photo slopes it) | position [seen]; look [seen sv 2026-07]; slope [inferred] |
| `ent_nw1` | entrance=yes, bar NW face | (29.5, 35.0) | 1 unit, 2 leaves, silver frames, flush, no canopy, no steps, dark glass wall | [seen sv 2026-06] |
| `ent_nw2` | entrance=yes, NW pod | (-12.7, 10.6) (OSM (-11.3, 11.5)) | 1 unit, 2 leaves, silver frame, flush, no canopy | look [seen sv 2026-06]; position moved 1.5 m [inferred] to fit a pair |

The OSM node at (-32.4, -41.1), level=1, wheelchair=yes, is 21 m outside the footprint (MacKimmie Tower side): not modelled.
Which door is the public "main" is open: OSM tags the WSW jog `main`; photos and the covered footway make the A-frame the
visible main entrance, so the A-frame is the before/after camera.

## Facade colours [seen sv 2026-06..09]

Ground storey = dark tinted curtain wall (`cf_glass_dark`, thin silver mullions, one transom) on every face except the SE face
(grey precast panel + small windows, [inferred]: no photo; tint now grey (0.52, 0.53, 0.55), was beige from the older photo 037).
Upper storeys keep `cf_glass_blue` bays. Not modelled though seen: angled window pods on the tower side, solar-pattern spandrel
cells beside the A-frame, grey concrete wall and slit window right of the main canopy, tan/grey panels left of the wing door, wall signs.
Street View refs are view-only: `renders/view_only/cmp_sv_*.jpg` (gitignored). Photo panos snap, so the renders sit ~10 m off.

## Remaining [inferred]

- NW face and WSW end: no photo. The satellite shows small pods along the NW face (in the OSM ring);
  materials copy the other faces.
- Wing WSW face and the wing's link to MT: no photo.
- The cantilevered box position on the wing.
- Trellis grid density and exact heights (proportion only, no fitted point on the trellis).
- Main entrance position/unit count, wing overhang slope, A-frame opener post; the OSM door (-32.4, -41.1) is not covered.
- Window grid (bay width 3.5 m) and PV frit pattern.

## Remodel notes (archkit)

Only the committable-free view-only photo 037 was re-fetched (UCalgary media URL
`https://ucalgary.ca/sites/default/files/2023-05/230523_Spring-Season-on-Campus-037.jpg`, saved at 1500 px in
`refs/view_only/`); the other view-only photos were not available in this worktree. No LiDAR run: the 2020 DSM has
no building. A-frame geometry is hand-built with `K.face` (clipped triangles, legs, soffit); only the door wall is an
`ak.entrance` in a synthetic 4-vertex wall. Gap in the kit: no triangle/sloped-cut facade helper.
