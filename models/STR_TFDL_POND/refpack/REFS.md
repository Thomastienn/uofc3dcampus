# STR_TFDL_POND - TFDL ponds: deck, strip, railings, planters: references

Frame: origin 51.07730, -114.13085 (in the east pond), +X east, +Y north; every piece stands on the viewer
terrain. Tags: [seen] photo, [sat] Esri World Imagery, [osm].
Photos are view only (Apple Look Around), kept outside the repo in `local/refs/outdoor-east/` (SOURCES.md).
Look Around links open the map at the given point; the panorama is a few metres away.

## Sources (seen 2026-12-03/04)

| Source | Shows |
|---|---|
| Apple Look Around, https://maps.apple.com/?ll=51.07723,-114.13106&z=19 heading N | diagonal path with steel post and cable railings on both sides, west pond, planter at the north end |
| Apple Look Around, https://maps.apple.com/?ll=51.07728,-114.13112&z=19 heading E | walkway between the ponds, railing and dark fascia on the west pond side, timber deck, bench block |
| Apple Look Around, around the TFDL west side and the pond's south-east edge | deck from the north, south-east timber strip, planters at the deck ends |
| Esri World Imagery z20 around 51.07730,-114.13100 | deck width (~2.3 m), strip, railing lines, planter positions |
| OSM way/469597839 (east pond), way/469597838 (west pond) | pond outlines; the water is drawn by the viewer from these |

## Modelled
- Timber deck 2.3 m wide along the east pond's west edge, with a dark fascia down to the water [sat + seen].
- Concrete bench block midway along the deck; grey planters at both deck ends [seen + sat].
- Timber strip 1.8 m wide along the pond's south-east (diagonal) edge [seen + sat].
- Steel post railings (1.05 m, posts ~1.5 m apart, cables on md/hi): walkway west edge with fascia, diagonal
  path pond side, short path west edge [seen + sat].
- Grey planter at the path's north end [seen].

## Left out
- Water (viewer draws it from OSM), reeds and planting, the bubbler, OSM benches, lamps, deck board joints.

## Compares
`renders/view_only/cmp_*.jpg` (photo | render, view only, gitignored). Camera spots are approximate; the
Blender scene has no water, so the fascia reads tall and dark there.
