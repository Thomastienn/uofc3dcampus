# Washrooms, water and microwaves

Research note for campusfinder. The main campus is the focus; other UCalgary campuses are covered where a
source makes it cheap.
Question: which amenity data can the map show beside rooms: all-gender washrooms, drinking water and
microwaves? Where does it come from, how much of it lands on our floor plans, and what is missing?

Built 2026-12-01. Script: `scripts/fetch_amenities.py` -> `data/amenities.json`. Tests:
`tests/test_fetch_amenities.py`.

## Verdict

- **All-gender washrooms: 35 of 52** rooms in the Students' Union guide match a washroom space on our
  plans by its exact label: 34 of 47 on the main campus, 1 of 5 on Foothills. The other 17 have no space
  with that label; they are left out rather than mapped to a nearby room.
- **Water: 40 points** (34 UCalgary bottle refill stations, 6 OSM), all on the main campus grounds and
  all inside a building footprint. Only 3 have a confirmed floor (OSM `level:ref`); the other 37 are put
  on the building's ground floor as a guess (`floorConfirmed: false`).
- **Microwaves: building level only** (MSC and ICT). No source gives the exact spot. Since 2026-12-29 they are places of
  their own, with more of them: `little-known.md`.
- **No men's or women's washroom data** is stored.

## Sources

| What | Source | URL | Date |
| --- | --- | --- | --- |
| All-gender washrooms | Students' Union (Q Centre), 2025-2026 Gender-Inclusive Washroom Guide, PDF, 34 pages | <https://su.ucalgary.ca/wp-content/uploads/2025/11/2025-2026-Gender-Inclusive-Washroom-Guide.pdf> | pages "Last Updated" October or November 2025; read 2026-12-01 |
| Bottle refill stations | UCalgary sustainability "Interactive Campus Map" (Google My Maps, built for research study REB20-0815) | KML: <https://www.google.com/maps/d/kml?mid=1cxNhNEq46FyvW5MqfsnaE8X8Vdq9nmI&forcekml=1> | fetched 2026-12-01 |
| Drinking water | OpenStreetMap via Overpass: nodes `amenity=drinking_water`, or `man_made=water_tap` + `drinking_water=yes`, inside way 4814074 (University of Calgary grounds) | <https://www.openstreetmap.org/way/4814074> | fetched 2026-12-01 |
| Microwaves | UCalgary News, "Food Insecurity and Campus Resources" | <https://news.ucalgary.ca/news/food-insecurity-and-campus-resources> | Aug. 21, 2023 |

The guide is hardcoded in the script (`ALL_GENDER`); it is not parsed at runtime.

## All-gender washrooms

- The guide's contents page calls both MacEwan Hall and Mathison Hall "MH". Its detail pages call
  Mathison Hall "MTH". So `MH 206W` is our `MH` (MacEwan Hall) and `112W 121W 123W 212W 312W 412W` are
  our `MTH` (Mathison Hall). Both match on that reading: `MH/F02` 206W, `MTH/F1` 112W, `MTH/F2` 212W,
  `MTH/F4` 412W.
- Matching: the label as printed, then without the building prefix (`CHC122W` -> `122W`, `EDT03W` ->
  `03W`, `KNA163W` -> `163W`). The label must name exactly one space in the building.
- Every matched space has kind `washroom`. Each matched floor agrees with the guide's page, except
  **MSC 460W and 461W**: the guide lists them on its MSC "Floor 1" page ("Only accessible when taking an
  exam"); our plans have them on `MSC/F04`. The 4xx numbers fit floor 4, so they are kept.
- Unmatched (17), with the nearest labels on our plans; none is used in their place:

| Guide | Guide floor | Our plans |
| --- | --- | --- |
| BI 175W | 1 | 175, 175A, 175B, 175C, 175V |
| CHE 203W | 2 | 203, 203A (202W matches) |
| HNSC 413W | 4 | 413 |
| KNA 107W, 108W | 1 | 107, 107A, 107V, 108 (change rooms in the guide) |
| MTH 121W, 123W | 1 | 121, 121Z, 123Z |
| MTH 312W | 3 | 312Z |
| MFH 3303W | 3 | 3303V (3301W, 3302W match) |
| OO 223W | 2 | no 223 label at all |
| PF 2250W | 2 | 2250, 2250A-G, 2250X-Z |
| PF 3240W | 3 | 3240, 3240V, 3240X-Z |
| SS 135W | 1 | 1135W on floor 11 (a different room), 1351, 1352 |
| HMRB G11W, G21W | 1 | HMRB G1 draws washrooms 10W and 20W only |
| HSC 1497W | 1 | no 1497 label (1496W matches) |
| HSC G313W | G1 | G312W, no G313 label |

  Most likely the plans predate the washroom (re)numbering, or the washroom is a sub-room the plans do
  not split out. Fixing these needs a site visit or newer plans.
- The guide has no Spy Hill, Downtown or Rothney entries. The Cumming School of Medicine's
  [Foothills washroom map](https://cumming.ucalgary.ca/sites/default/files/teams/7/Foothills%20Campus%20Washroom%20Map.pdf)
  (2024) names the same five Foothills rooms.

## Water

- Projection: `build_layout.to_world` (equirectangular around `LAT0, LON0 = 51.078, -114.13`, x east,
  z south), the same function the viewer copies for map places (`viewer/src/map/ground/osmGround.ts`). Check:
  OSM footprint bbox centres against `data/layout.json` building centres differ by about 1 m (TFDL,
  ICT, MTH, HNSC, PP, CDC) and 5 m for MSC.
- UCalgary map: the "Bottle refilling Stations at UCalgary" folder holds 34 points. One is spelt
  "Bottle Refliing Station at CH", so the script keeps placemarks named *or filed in a folder named*
  "refill". The other folders (LEED buildings, edible gardens, stormwater) are ignored.
- OSM: 6 nodes. Names: "Bottle refill station" when `bottle=yes` or `fountain` has `bottle_refill`,
  "Water tap" for a bare `man_made=water_tap`, else "Water fountain".
- Campus filter: inside the OSM grounds way 4814074. All 40 points pass, including CDC and PP at the
  west edge (the `in_core` check in `fetch_osm.py` would wrongly drop those two).
- Building: OSM footprint rings from `data/osm.json`. Craigie Hall is one OSM way, so CHC-CHG use their
  `data/layout.json` boxes. When shapes overlap, the nearest centre wins. All 40 points fell inside a
  building, so no point has `floorId: null`.
- Floor: OSM `level` here is 0-based (`level=0` with `level:ref=1`), so only `level:ref` is used, and
  only when it names exactly one floor of the building: 3 points (`MSC/F01`, `MSC/F02`, `MH/F02`). The
  node with `level=1` and no `level:ref` gets the ground floor, unconfirmed. Ground floor is G1 (order
  0) when the building has one, else 01 (order 1); this also covers `HNSC/F1`.
- Duplicates: none within 3 m. The closest pair is two UCalgary points in MacEwan Hall 3.7 m apart
  ("Bottle refilling station" and "Elkay Bottle Refilling Station"); possibly one station entered twice,
  kept as two. The closest UCalgary-OSM pair is 9 m (MSC, different floors).

## Gaps

- Other campuses: neither water source has a point on Foothills, Spy Hill, Downtown or at Rothney, and
  no microwave is listed for general use there (the lactation space in HSC G730 has one; not counted).
- No men's or women's washrooms. The floor plans have no gender text. OSM tags gender on about 40
  campus washrooms, but their floor tags are unreliable, and a wrong gender is worse than none, so v1
  skips them.
- Water floors are a guess for 37 of 40 points. The UCalgary map has no floor at all; a station shown
  on the ground floor may be on another floor.
- Microwaves: building level only. The 2023 article names MSC and ICT and nothing more precise.
- World points come from OSM-anchored lat/lon. Floor plans placed by `build_layout.py` can sit a few
  metres off that frame (MSC about 5 m), so a point near a wall may draw just outside a room.

## Credits

- Students' Union, University of Calgary: 2025-2026 Gender-Inclusive Washroom Guide.
- University of Calgary Sustainability: Interactive Campus Map (bottle refill stations).
- © OpenStreetMap contributors, ODbL.
- UCalgary News: "Food Insecurity and Campus Resources" (Safia Ihsan Ali, 2023).
