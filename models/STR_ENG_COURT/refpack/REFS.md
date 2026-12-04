# STR_ENG_COURT - Engineering south courtyard: references

Frame: origin 51.07993, -114.13171 (on the terrace wall), +X east, +Y north; z 0 = viewer terrain at the
origin (3.71 m above the LiDAR datum). Seat walls are referenced to 51.07953, -114.13200.
Tags: [seen] photo, [sat] Esri World Imagery, [lidar] NRCan HRDEM 1 m (2020), [osm], [inferred].
Photos are view only (Apple Look Around 2025), kept outside the repo in `local/redo/oe_scratch/eng/`.

## Sources (seen 2026-12-03)

| Source | Shows |
|---|---|
| Apple Look Around, https://maps.apple.com/?ll=51.07986,-114.13192&z=19 heading NE (`w2`) | wall from the west: stair-head block, two grey service doors, terrace wall, grass bank |
| Apple Look Around, https://maps.apple.com/?ll=51.07984,-114.13176&z=19 heading S (`n3`, `t3`) | block coursing, face-mounted leaning posts, eight cables + top rail, bank against the wall |
| Apple Look Around, https://maps.apple.com/?ll=51.07953,-114.13195&z=19 heading NE (`p1`) | curved concrete seat walls, slatted tops, plaza |
| Apple Look Around, https://maps.apple.com/?ll=51.07948,-114.13183&z=19 heading NW (`q1`) | seat walls with grey slats from the south |
| Esri World Imagery z20 (`sat_court`, `sat_seat`) | seat wall paths, bank toe |
| NRCan HRDEM DSM/DTM | walk 2.15 m (north) to 2.8 m (y -24), terrace deck 6.3 m to 5.5 m, bank toe |
| OSM way/492187652 | steps behind the wing (not seen, not modelled) |

## Modelled
- Charcoal block wall in 0.2 m courses, x -1.15..-0.05, y 6.65..-25: sloped stair wing, stair-head block
  (5.25 m over the walk) and terrace wall whose top follows the deck [seen + lidar].
- Single and double steel service doors 2.2 m with narrow vision slots [seen].
- Face-mounted posts every ~1.6 m leaning out, eight cables and a top rail, 1.05 m [seen].
- Grass bank, toe from LiDAR, height from the photos (0 to 2.5 m over the walk) [lidar + seen].
- Seven curved concrete seat walls (0.45 m wide, 0.45 m high) on the viewer terrain, slatted segments
  where seen [seen + sat]; paths about 0.5 m.

## Left out
- Steps behind the wing (OSM, not seen), west bank stairs and cheek walls (seen in `p1`, part of the ground
  work), plaza paving pattern, lamps, bike racks, planting.
- Removed from the earlier version: guessed bank heights (to 3.9 m) and the five-wire fence.

## Compares
`renders/view_only/cmp_*.jpg` (photo | render, view only, gitignored). Pano positions are approximate.
