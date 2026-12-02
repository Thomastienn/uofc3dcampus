# DTC reference pack

University of Calgary Downtown Campus, 906 8 Avenue SW (north-west corner of 8 Ave and 8 St SW).
A six-storey medical office block, reclad in 2010-11.

Marks: **[seen]** in a listed photo, **[plan]** read from `plans/`, **[inferred]** deduced.
Model frame: origin = vertex-mean centroid of OSM way/213878577. z = 0 is the ground floor.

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
| 8 St (east) | dark zinc, four rows of 13 small windows, a fifth short row at the north end, storefront and light fascia, second-floor glazing whose zinc edge slopes down northward | [seen] ref1; window count and spacing approximate |
| 8 Ave, east block | zinc with four rows of punched windows over two glazed floors and white piers | [seen] view-only |
| 8 Ave, wing | tall curtain wall over a storefront | [seen] view-only |
| North alley, east block | flat dark panels with a few windows | [seen] view-only, window layout [inferred] |
| Above the low roof | ribbon windows (wing), zinc with windows (east block) | [inferred] |
| West end of the wing | blank (the parkade abuts) | [inferred] |

Not modelled: the diamond pattern of the shingles (horizontal panel joints stand in), lettering,
the parkade next door and its kinetic artwork (a separate structure).
