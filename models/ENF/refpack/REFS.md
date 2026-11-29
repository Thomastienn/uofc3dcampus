# ENF reference pack

Engineering Block F, Schulich School of Engineering, University of Calgary. Completed 1982, the
last block of the original complex (civil engineering wing). No front entry: the main access is
the link through Engineering Block E (ENE), whose tall south block stands against ENF's north
edge (x -5.6..21.5). The south face looks over a treed slope to the campus road.

Marks: **[seen]** in a listed photo (all view-only here), **[plan]** from refpack/plans,
**[inferred]** deduced, not seen. Model frame: metres, +X east, +Y north, origin = vertex-mean
centroid of OSM way/270493220 (51.079437, -114.1325947). z 0 = floor 01.

## Photos

No ground photo of the existing building was found (KartaView frames from the lot W and the road
S show only trees in front of it). Used:

| File | Licence | Viewpoint | Shows |
|---|---|---|---|
| vo_esri_enf.jpg | view only | aerial, roofs lean ~0.33 m E per m of height | footprint, roof levels, P1 boxes, rooftop fans, pier rhythm on N/S edges, cream W wall in the lean |
| vo_gec_..._cam_02_ORTHO_FALL | view only | S elevation rendering of the proposed re-clad | 3 storeys at grade on the S side, set-back penthouse right of centre |
| vo_gec_..._cam_01_WARM_LIGHT | view only | SW rendering of the proposal | same massing |

Coverage: roof (aerial); S face (proposal rendering, massing only); N, E, W faces: none.

## Plans

`python3 -I models/_tools/extract_plans.py ENF`: floors 02, 03, B1, B2 all match OSM (outline IoU
0.92-0.96, footprint/OSM IoU 0.96, centroid offset -0.63, 0 m). No offset applied. Floor 01 covers
only the N half (area 671 m2): its S half is open to B1 (double-height lab) [plan]. P1 is a partial
penthouse [plan]: an east box x -1.8..17.1, y -6.9..9.55 and a west strip x -21.1..-1.8,
y -6.8..0.8 that runs W to the stair tower (x -27.6..-20.5, y -1.5..2.8).

## Massing

| Item | Value | Mark |
|---|---|---|
| Footprint | OSM ring; N edge between the nodes shared with ENE pulled 5 cm S | [plan] [seen] aerial |
| Main block | 3 storeys x 4.0 m, roof 12.0, parapet 0.6 (top 12.6) | storey count [plan] + GEC elevation; height [inferred]: Esri lean of the W wall ~3.5 m (~11 m), the GEC elevation ratio gives ~13.5 m to the cornice |
| P1 east box | roof 12.0 + 4.2 = 16.2 | [plan] outline; height [inferred] from its Esri lean (~4.8 m, ~14.5 m) and longest roof shadow |
| P1 west strip + W stair | 12.0 + 3.4 = 15.4 | [plan] outline; height [inferred] from its shorter shadow |
| Rooftop fans | one 7 x 3 x 1 m louvre box on the east box | [seen] aerial; size [inferred] |
| Basements B1, B2 | not exposed | [inferred]: the GEC S elevation shows floor 01 at grade; the W lot looks level with floor 01 |
| Facade piers | the plans show ~0.4 m piers every ~3 m on N and S; not modelled, the punched tile carries them | [plan] |

## Materials

| Face | Tile | Mark |
|---|---|---|
| N and S faces | precast_punched_40 tinted (0.86, 0.82, 0.75) like ENE, cream_precast parapet band | [inferred]; colour from the cream W wall in the aerial |
| E and W ends, stair bumps | cream_precast, blank | [inferred] |
| P1 west strip | precast_punched_25 (offices 403-405) | [inferred] |
| P1 east box | cream_precast, blank | [inferred] |
| Roofs | roof_membrane, grey_mid cap, concrete parapet inner face | [seen] aerial |

## Cameras (view-only cmps in renders/view_only/)

- vo_top: loc (2.5, 0, 1000), target (2.5, 0.01, 0), 423.5 mm, 708 x 416, against vo_esri_enf.jpg
  cropped to native px (167..875, 292..708). Footprint and P1 boxes match once the ~1-5 m E lean
  is allowed for.
- vo_gec_south: loc (2.4, -400, 9.7), target (2.4, 0, 9.7), 164.6 mm, 1050 x 525, against the GEC
  ortho rendering. Width and ground line match; the proposal is taller (new roof, ~13.5 m cornice).
  No mk.fit_camera fit: both cameras were set from the image scale.
