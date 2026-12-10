# DTC reference pack

University of Calgary Downtown Campus, 906 8 Avenue SW (north-west corner of 8 Ave and 8 St SW).
A six-storey medical office block, reclad in 2010-11.

Marks: **[seen]** in a listed photo, **[plan]** read from `plans/`, **[inferred]** deduced.
Model frame: origin = vertex-mean centroid of OSM way/213878577 (not geo-registered beyond OSM; plans are
misplaced, see below). z = 0 is the street-level floor.

## Plans

F02 outline/OSM IoU 0.915; F03-F06 0.648 is expected (the north part stops at two storeys).
**F01 is misplaced in data/layout.json: about 8 m east of F02** (IoU 0.762; its walls and stairs
are offset by the same amount). B1 is a partial basement. The model follows OSM and F02-F06.

## Massing

| Part | Value | Mark |
|---|---|---|
| East block (zinc), 6 storeys | x 11.4..32.6, full depth; roof 24.2, parapet 24.8 | [plan] + heights [seen, fitted to ref1] |
| South-west wing (glass), 6 storeys | x -44..12, y -14..7; parapet 23.6 | [plan]; height [seen view-only, approx] |
| North part, 2 storeys | x -44..13, y 5..24; parapet 8.5 | [plan] + aerial; height [inferred] |
| Entrance recess and glazed canopy | x -0.6..11.6 on 8 Ave | [plan] + aerial |
| Roof boxes | two on the wing | [seen] aerial, heights [inferred] |

## Faces

| Face | What | Mark |
|---|---|---|
| 8 St (east) | dark zinc, four rows of 17 small near-square windows (1.3 x 1.5 m), a fifth short row at the north end, storefront and light fascia, second-floor glazing whose zinc edge slopes down northward | [seen sv 2016-06 east + SE photosphere shots, view-only] and ref1; count ~17 per row from distant shots (+-1) |
| 8 Ave, east block | zinc with four rows of punched windows over two glazed floors and white piers | [seen] view-only |
| 8 Ave, wing | tall curtain wall over a storefront | [seen] view-only |
| North alley, east block | flat dark panels with a few windows | [seen] view-only, window layout [inferred] |
| Above the low roof | ribbon windows (wing), zinc with windows (east block) | [inferred] |
| West end of the wing | blank (the parkade abuts) | [inferred] |

Not modelled: the diamond pattern of the shingles (horizontal panel joints stand in), lettering,
the parkade next door and its kinetic artwork (a separate structure).

## Heights (ported from the old build, archkit remodel 2026-12)

| Item | Value | Mark |
|---|---|---|
| Storefront head / white fascia top / zinc bottom | 3.8 / 5.0 / 8.3 m | [seen] fitted to ref1, approx |
| East block roof / parapet top | 23.0 / 23.6 m | [lidar] 23.0 (NRCan HRDEM 2020) |
| Wing curtain wall top | 23.6 m, level with the east block | [seen] |
| Wing roof / parapet top | 27.6 / 28.2 m | [lidar] 27.6 (99th pct 28.2) |
| Louvred top storey of the wing | 23.6..28.2 m, thin horizontal bands | [seen] Street View 2014 (SkyriseCities), band spacing [inferred] |
| North part parapet | 8.5 m | [plan] F02 vs F03 + aerial; height [inferred] |
| Window rows (floors 3-6) | centres 10.9, 14.5, 18.2, 21.7 m; 1.2 x 1.75 m | [seen] ref1, count/spacing approximate |
| Roof boxes on the wing | 2.2 x 2.2 x 1.0 and 5 x 3 x 1.5 m at (-14,-1), (-30,-3) | [seen] aerial, heights [inferred] |

Footprint choices: the OSM ring is split into three parts (east zinc block, wing, north part). The east
block's west face runs (11.4, -15.7) to (13, 22.4); the wing meets it at y -11.2 and y 4.8. The 8 Ave
entrance recess is 2.7 m deep (y -13.9 to -11.2, x -0.6 to ~11.7) [plan + aerial]; OSM's own ring shows
only a ~1 m notch there. The east face edge slopes down northward: glazing to u 21.7, zinc edge down to
4.2 m at u 31.7 [seen] ref1.

## Photo check 2026-12 (view-only: refs/view_only in the main checkout, never committed)

| Item | Photo | Mark |
|---|---|---|
| Zinc colour, 4 window rows, floor heights, sloping glazing at the south end of 8 St | sv 2016-06 (David Zip photosphere, 2 shots) | [seen sv 2016-06]; render vs photo: renders/view_only/cmp_sv_east_se.jpg |
| Window rhythm, east face | same | changed 13 -> 17 per row, 1.2x1.75 -> 1.3x1.5 m [seen sv 2016-06] |
| Flat grey canopy at the SE corner (u 0..6 on the 8 St face, 3.8 m, 1.6 m deep) | sv SE shot | added; width/depth [inferred] |
| Pale pier at the SE corner | sv SE shot | the cream pier at u 0.3 already exists [seen sv 2016-06] |
| Wing curtain wall: grey-blue glass, pale mullions, transoms, cream ground band, glazed sloping canopy over the recess | Mapillary 2018-08-01 (2 frames, lvl5, CC BY-SA, not committed here) | [seen mly 2018-08-01] |
| Main and 8 St doors (leaves, frame, transom, steps) | none shows them | [inferred] (no free or Street View close-up exists) |
| North face, wing west end, above-low-roof faces | none | [inferred] |

## Entrances (OSM entrance nodes from data/osm_paths.json; node ids not available offline)

| Door | Position (model frame) | OSM tags | Model | Mark |
|---|---|---|---|---|
| Main | (9.6, -11.2), wing wall 2 (recess back), u 10.2 | entrance=main, door=hinged, wheelchair=limited, level 0 | 2 leaves 1.0 m, transom, 0.3 m recess, opener post; glazed canopy at 4.7..5.0 m over the recess | position [osm]; look [inferred]; canopy [seen aerial] + [seen mly 2018-08-01] |
| Shop 731 | (31.5, -8.5), 8 St face u 7.7 | entrance=shop, access=customers, door=hinged, wheelchair=limited, 731 8 Street SW | same type, 2 leaves | position [osm]; look [inferred] |
| Shop 727 | (31.7, -2.8), 8 St face u 13.4 | entrance=shop, door=hinged, wheelchair=limited, 727 8 Street SW | same type | position [osm]; look [inferred] |
| 709 / 705 8 St | (19.2..19.9, 34.5..47.1) | entrance=shop (709 delivery=designated, wheelchair=yes; 705 access=no) | not modelled: north of the footprint | [osm] |

No eye-level photo of the doors is committed (the old pass used view-only Street View): leaf count,
recess depth and transom are [inferred] from the storefront rhythm (white piers every ~4.6 m).

## Remodel notes

- Materials (7): cf_metal_dark (zinc, louvres), cf_precast_cream (fascia, piers), cf_glass_clear
  (curtain wall, storefront, tinted grey), cf_glass_dark (punched windows), cf_mullion_black,
  cf_concrete_grey (rear walls), cf_roof_grey. lo merges to 3.
- ref1 camera: the face points are nearly coplanar so `mk.fit_camera` drifts underground; the camera is
  placed by hand (47, -33, 2.0), heading north, 10 degrees up, 28 mm. Match is approximate (building a
  little too large).
- Still missing: the shingle diamond pattern (zinc is flat), lettering, the parkade next door.
