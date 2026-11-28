# AD reference pack

Administration Building (AD), University of Calgary, 539 Campus Place NW. Opened September 1960
as the Arts and Education Building; inner courtyard added August 1969 (now the glass-roofed
atrium); renovated about 2013-2015 (LEED Canada Gold). Two storeys above ground plus basement
B1.

Marks used below: **[seen]** = visible in a listed photo. **[plan]** = read from the floor
plans in `plans/`. **[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/4973043
(51.0781224, -114.1271246). z = 0 is the floor 01 level.

## Photos

Committable (`../refs/`, see `../refs/SOURCES.md`).

| File | Licence | Face / viewpoint | Features |
|---|---|---|---|
| ref1_jgcab.jpg | CC BY-SA 4.0 | Atrium interior, ground level | Glazed vaulted roof over the atrium; brown-brick inner walls with white-framed windows (interior only, not modelled) |
| ref2_jgcab_campus.jpg | CC BY-SA 4.0 | From MacKimmie Tower looking SE, ~150 m | Middle distance, mostly behind trees: flat gravel/membrane roof with a silver barrel-vault skylight. Identified as AD from direction and the PF brick block behind it; not certain |
| ref3_ashmbishop_bridge.jpg | CC0 | Bridge interior at (15, 55) | Enclosed walkway, glazed both sides, dark frames over a low solid wall, wood ceiling |

View only (`../refs/view_only/`, gitignored).

| File | Face / viewpoint | Features |
|---|---|---|
| v1_ucalgary_facilities.jpg | Probably the ENE face at the E corner, with the SSE end receding left (winter morning light); ground level, ~25 m | 2 storeys; thin white fascia over a sloped white soffit, deep overhang; low dark plinth; ~10 m white-panel corner block with a 2-window glazed bay (dark glass, blue-grey panels); end face: white-framed window pairs over blue-grey panels; beyond the corner block, an entrance recess with a canopy, then tall white-framed windows |
| sat_esri_z19.jpg | Roof, vertical | White membrane roof with drainage seams; central glazed barrel vault along the long axis (~7-9 m wide, ~40 m long); small roof unit W of the vault's N end; dark sloped roof unit S of the vault; bridge roof running N from the NE face |

## Massing

- Footprint [plan]: floor 02 outline, a 92.6 x 43.1 m rectangle on a NNW-SSE axis. The OSM ring
  is ~1.2 m larger all round, which matches the roof overhang [seen v1, sat]. Plan/OSM IoU 0.86
  is explained by that overhang; centres agree to ~0.7 m, so no plan shift was applied.
- Entrance recesses at floor 01 [plan]: ENE face 10.2 m from the E corner, WSW face 10.2 m from
  the S corner and ~18 m from the W corner. Modelled as storefront patches, not recesses.
- Heights [inferred from v1 proportions, storey count seen]: floor 02 at 4.5 m, wall head 9.0 m,
  fascia 9.5-9.8 m, plinth to -0.7 m.
- Atrium [plan: floor 02 hole 38.7 x 11.9 m; seen ref1, ref2, sat]: glazed vault 40 x 9 m,
  0.6 m curb, 2.5 m rise. Vault width and rise [inferred from sat].
- Roof units [seen sat, positions approximate; heights inferred].
- Bridge [plan floor 01, seen ref3 interior, sat roof]: enclosed walkway N to the neighbouring
  building at floor 01 level; height 4.0 m and the dark support band below it [inferred].
- Basement B1 [plan]: not modelled beyond the plinth.

## Facades

- ENE face, E corner block [seen v1]: white panels, glazed bay.
- SSE end [seen v1, oblique]: window pairs over blue-grey panels (precast_punched_60, blue-grey tint).
- ENE middle [seen v1, far]: tall white-framed windows (precast_punched_40) [mostly inferred].
- WSW face, NNW end, other corner blocks [inferred]: mirrored from the seen faces.
- Roof membrane [seen sat]; soffit and fascia white [seen v1].
