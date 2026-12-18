# Outdoor ground: sources

What `viewer/src/map/ground/outdoor.ts`, `viewer/src/map/ground/barriers/` and `viewer/src/map/ground/planting.ts` are built from. Imagery was reference only; none is stored.

- Fence lines and shelter footprints: OpenStreetMap, (c) OpenStreetMap contributors, ODbL (way ids in the code).
- What stands where (fence looks, buff plaza paving, furniture): the outdoor survey of 2026, viewed in Google Street View
  (UC Geospatial photospheres) before that route was dropped, Apple Look Around and UCalgary pages.
- Surveyed paving patterns (viewer/src/map/ground/paving.ts: MacEwan Hall plaza, EEEL street, Engineering walks and court,
  Kinesiology approach, Swann Mall walks): Apple Look Around (2025) and Esri World Imagery, viewed only; tones sampled by eye.

Assumed, not seen: Field 1 fenced on its north
side only (the side seen from the road); Scurfield patio count (two tables, two benches); shelter facing.

Re-checked in Street View 2026-12-03: 32 Ave median fence, Lot 54 chain-link, Field 1 north chain-link (seen);
Child Care yard fence is galvanised, not black (recoloured). Dropped the EEEL west help phone (no source found).

## From OpenStreetMap (`data/osm_ground.json`, refetched 2026-12-17)

Mapped, drawn as given: barrier, gate, speed bump, traffic island, bleacher and tree row positions; `surface`, `width`, `height`,
`maxheight`, `fence_type`, `locked` and `leaf_type` tags. Every other tag stays in the file, undrawn.

Guessed where OSM gives no tag (the guess is made at bake time and is never written to the file):

- Heights: wall 1 m, hedge 1.1 m, jersey barrier 0.81 m, chain-link 1.8 m, railing 1.05 m, other fences 1.2 m, gate 1.2 m,
  speed bump 7 cm. A retaining wall's height is the step in the LiDAR ground 1.5 m either side of it, at least 0.4 m.
- Surface colours (outdoor.ts `SURFACES`) and the size of bleacher steps. A bleacher faces the nearest mapped field.
- Turning circle radius, 10 m: four round the campus measure 10 to 11 m on Esri World Imagery (viewed only).
- Trees along a mapped row: only outside the LiDAR's reach, about 11 m apart (the median gap of the LiDAR tops on the rows mapped
  round the campus) with uneven gaps. Inside its reach the LiDAR tops already stand there.

Barriers are drawn on the main campus and its edges only; those round the other sites stay in the file.
