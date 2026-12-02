# CSSH, Cenovus Spo'pi Solar House: reference pack

One-storey research house (University of Calgary entry in the 2011 Solar Decathlon), standing on
OSM way/270496858 beside Collegiate Place. Still present in the 2026 Google aerial layer.
Looks follow the newest imagery. All photos are view-only (see `refs/SOURCES.md`), so no photo
or comparison image is committed.

## Evidence

| Source | Date | Shows |
|---|---|---|
| Google and Esri aerials | Google layer marked 2026 | arched white roof, PV grid on the south slope, 3 dark units at the ridge, 6 pale strips south of the house |
| Google Street View from the west | marked 2023 | west end, white shell wrapping down the north side, brown boards, NW ramp, SW stairs, railings |
| Flickr photo from the SW | taken 2014 | west end detail, south wall, deck with boarded skirt, east-end glazing on the south wall |

## Per face

- **Roof** [seen]: arch from the north deck level over a ridge to a south eave. 7 x 5 PV modules,
  3 dark units across the ridge. Heights (ridge 4.75 m, eave 2.95 m, deck 0.9 m) are estimated
  from the photos, about +/- 0.4 m.
- **West** [seen]: recessed boarded end wall, boarded bump-out with a high window and two grey
  electrical boxes, glass door south of it, tall window north of it, stairs at the SW, concrete
  ramp at the NW, black railings.
- **North** [seen]: white shell down to the deck. No openings were visible; none modelled.
- **South** [seen]: boards (vertical in 2014), deck edge, one glazed door pair toward the east end
  (position approximate), short railing at the east end.
- **East** [inferred]: recessed end wall and bump-out taken from the floor plan, mirrored from
  the west treatment. No photo; no windows, doors or equipment modelled.
- **Footprint** [plan]: end walls, bump-outs and the curved north and south walls follow the floor
  plan outline. Roof extent follows the aerial.
- **Ground** [seen]: the 6 pale strips are visible from above only. Their use and height are
  unknown; they are drawn as flat slabs.

## Left out

Name sign and logo, shrubs, temporary fencing and bins, rafter tails, lamp and alarm bell.

## Notes

- Plan outline against OSM: IoU 0.77. The OSM ring has no end notches and a straight south edge.
  The plan outline matches the aerial roof width, so it was used.
- The model's z = 0 is the ground; the interior floor is the deck at 0.9 m.
- The trim sheet has no wood tile. `concrete_board` tinted brown stands in (turned a quarter for
  vertical boards). PV modules use the `glass_black` swatch.
- QA: `qa_check.py --profile game` passes. Accepted warnings: UV overlap (shared trim sheet) and
  hidden back-to-back faces.
