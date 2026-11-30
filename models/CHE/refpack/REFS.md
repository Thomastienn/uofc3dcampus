# CHE (Craigie Hall Block E) reference pack

Marks: [seen] in a photo, [plan] from the floor plans, [inferred] deduced, not seen.

## Frame and footprint
- Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of the CHE plan outlines
  (no per-block OSM ring), centroid_latlon 51.0764383, -114.1301872. z = 0 is the floor 01 level.
- Footprint: floor 02 plan outline from `data/layout.json` [plan]. F01 is the same bar (area 863.5 vs
  864.6 m2); F02 is used for the full height because it carries the fins on the SW wall too. The NE wall
  matches OSM way/4973053 within ~0.3 m; Esri roofs match after the ~3 m NE lean. No plan sheet offset
  was applied.
- Siblings: CHD abuts the E wall from (11, -1) to (18, -13); CHF abuts the NW end. CHE is the F02
  outline minus the CHD and CHF floor 01/02 outlines grown by 5 cm (3.8 m2 removed); the penthouse is
  cut the same way against CHD. CHC and CHG do not touch CHE.
- RT link (OSM way/35961860): RT models its half up to its cut edge; CHE models the rest from 5 cm past
  that edge, running 0-0.5 m into the CHE wall (hidden), 0.37 m clear of CHF.
- Bridge to the Art Building (OSM way/1323994778): landing W of the S end plus the deck, cut halfway
  between the CHE S corner and the AB end at (7.2, -38.5). AB does not model it.

## Massing
| Part | Footprint | z (m) | Mark |
|---|---|---|---|
| Main bar, 2 storeys | E ring | -1.0 .. 8.7, parapet to 9.2 | storeys [seen ref1]; storey 4.35 m [inferred, as CHC] |
| Plinth (ground falls N to S) | E ring | -1.0 .. 0 | [city ground points; inferred split] |
| Penthouse | P1 plan | 8.7 .. 13.0 | [plan] outline, [seen ref1, Esri shadow] height ~4 m |
| RT link half | OSM | -1.0 .. 4.3 | [OSM] 1 level; height matched to RT [inferred] |
| Bridge half | OSM | 3.75 .. 7.95 (deck on F02, 4.35) | [OSM, Esri, seen ref1 roof]; on F02: OSM level=1, F02 corridor 201Z to the root, road clearance (see BR_AB_CHE REFS); soffit and roof offsets [inferred] |
| Basement B1 | larger than F01 to the S | below grade | not modelled [plan] |

## Faces
- NE (courtyard): white precast fins with dark grey angled bays, one window per storey [seen
  vo_uc_southcourt, view only]. Modelled as the plan sawtooth: short faces cream_precast, bays
  precast_punched_40 tinted dark grey.
- SW (Reeve Theatre / bridge side): same fin rhythm [seen ref1, blurry]; ground-floor details [inferred].
- NW end (against CHF) and SE end (bridge, against CHD): plain cream precast [inferred].
- Penthouse: plain cream with a louvre band on the long walls [massing seen ref1; louvres inferred].
- Roofs: gravel main roof, membrane penthouse roof [Esri, colours inferred].
- Link half: brown brick with dark fascia, copied from RT's half [inferred].
- Bridge half: cream fascia over a window ribbon [inferred; only its roof is seen].

## Heights
City 3D has one structure (1557113) for all of Craigie Hall; its rooftop is the CHD tower, so heights
come from the Qyd aerial fit (ref1, rms 7.3 px) and the CHC storey height.
