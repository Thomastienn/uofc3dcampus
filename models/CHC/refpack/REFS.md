# CHC (Craigie Hall Block C) reference pack

[seen] = in a photo, [plan] = read from the UCalgary plans, [inferred] = deduced, not seen.
Photos and URLs: `refs/SOURCES.md`. Plan plots: `plans/*.png`, `plans/outlines.json`.

## Frame and footprint

- No OSM ring for the block. Origin = vertex-mean centroid of the CHC plan outlines,
  `centroid_latlon` [51.076699, -114.129131] (from `extract_plans.py`).
- Footprint = plan outlines placed by `data/layout.json` (F01 1278 m2, F02 685 m2, F03 572 m2,
  B1 692 m2). Cross-check: 1269 m2 of F01 (99.3 %) lies inside OSM way/4973053 "Craigie Hall",
  and the CHC walls run on the OSM edges (SE, NE, NW). No plan offset needed.
- Bar (F01-F02): F02 outline, 35.3 m x 17.3 m, long axis 29.7 deg (SW-NE). The F01 SE wall is
  drawn with a saw-tooth of piers; the F02 straight line is the window plane.
- F03: SE part of the bar. A 3.3 m strip along the NW wall stays at the F02 roof; F03 is full
  width at the NE end (stair) and at the SW end [plan F03, Esri strip].
- Lecture-theatre wing (F01 only, rooms 105/110/118/119, tiered, windowless): NW of the bar
  [plan F01].

## Boundaries

- **CHD** abuts the whole SW wall. CHD's F01-F03 walls lie 0.15-0.23 m outside CHC's plan
  line; the CHC SW wall (bar and wing) is moved a further 0.05 m inward. That wall is a plain
  party wall in the model [inferred].
- **CHD upper floors over CHC**: CHD F04-F06 and P1 plans include an L-shaped piece inside the
  CHC footprint at its W corner, in CHC model coords about (-9.0,-21.8) (-12.1,-16.5)
  (-9.1,-14.9) (-13.6,-7.0) (-16.8,-8.8). The CHC model has its F03 roof (z 13.0) and
  coping (13.4) there; the CHD agent should start that piece above z 13.45 or make it a solid
  prism down to the CHC roof without a bottom face.
- **Glazed stair column** at the CHC/CHD junction on the SE side [seen ref1, hero]: left to CHD
  (it rises to the CHD tower top). Not modelled in CHC.
- **MFH pedway** (level 02): modelled in full by MFH (`PED` in models/MFH/build.py); its CHC end
  lies inside the CHC F01 outline (about 40 m2 overlap, hidden). CHC models no pedway part.
- CHE, CHF, CHG are 27-50 m away; no contact.

## Heights

- 3 storeys above grade on the SE face [seen ref1, hero, heritage]. Coping 13.4 m from the
  ref1 camera fit (10 points, rms 1.4 px, camera height 1.6 m): Z 0 / 4.35 / 8.7 / 13.0,
  coping band 0.4 m [seen].
- White penthouse over the SW half, about one tall storey (5.0 m), 1.2 m behind the SE face,
  along 0.6-16 m from the S corner, 6 m deep, louvre on its SE face, guard rail in front
  (rail not modelled) [seen ref1, hero; position from ref1 fit and Esri].
- Theatre wing roof 4.35 m, coping 4.95 m [lidar: DSM peak 1113.0 m asl over 317 m2; CHC z 0 = 1108.7 m].
- B1 not exposed on the SE face [seen]. Ground of the complex falls 1.9 m (City data); B1 may be
  partly exposed on the NE or NW sides [inferred, not modelled].
- City 3D struct 1557113 covers the whole complex (rooftop = CHD tower), so it gives no CHC height.

## Faces

| Face | Content | Status |
|---|---|---|
| SE (long, to University Way) | beige exposed-aggregate piers 1.6 m wide, 0.3 m proud, 3.05 m bay, one window per bay per storey, piers to the coping | [seen] ref1, hero, heritage; bay [plan] |
| NE end (to MFH) | punched precast, glazed entrance in the E corner recess | [inferred]; entrance [seen heritage, location inferred] |
| NW of bar above the wing, F03 setback wall | punched precast | [inferred] |
| Theatre wing NW / NE / SW | windowless beige precast | [inferred] (room 119 "no windows") |
| SW (party wall with CHD) | plain precast | [inferred] |
| Roofs | gravel, white penthouse with membrane top | [seen Esri] |

## Tiles

`precast_punched_25` tinted beige (window bays and other faces), `cream` swatch tinted for the
piers and caps, `cream_precast` for plain walls and the penthouse, `louvre_mech`, `storefront`,
`roof_gravel`, `roof_membrane`. No tile was missing; no pier/aggregate texture, so piers are a
tinted swatch.
