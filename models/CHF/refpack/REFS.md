# CHF reference pack

Craigie Hall Block F, University of Calgary (blocks F and G completed March 1966). Long
two-storey bar on the W side of the Craigie Hall complex: offices in the NW part, room 101 under
the raked hall 202 in the SE part. CHG (University Theatre) links to its E face, CHE abuts most
of its SE end, the one-storey RT link (OSM way/35961860) reaches its SE corner (left to CHE/RT).

Marks: **[seen]** = visible in a listed photo, **[plan]** = UCalgary floor plans (`plans/`),
**[lidar]** = NRCan HRDEM 2020, **[sat]** = Esri World Imagery, **[inferred]** = deduced, not seen.

Model frame: metres, +X east, +Y north. No per-block OSM ring, so the origin is the centroid of
the plan outlines (51.0768819, -114.130663), same as CHC/CHD/CHE/CHG. z = 0 is floor 01.

## Sources and dates

Full list with URLs and licences: `../refs/SOURCES.md`.

| Source | Date | Shows |
|---|---|---|
| ../refs/ref1_kv_131271777.jpg (KartaView, CC BY-SA 4.0) | 2017-09-25 | W face, hall part: blank aggregate panels between broad fins, ~9 m tall; cmp |
| ../refs/ref2_kv_225111615.jpg (KartaView, CC BY-SA 4.0) | 2018-04-09 | W face, office part, oblique: thin pilasters, floor 02 windows; cmp |
| view_only/kv_225111611.jpg (KartaView, CC BY-SA 4.0) | 2018-04-09 | W office face close: white-framed window with a transom, deep reveal, panel joints |
| view_only/vo_esri.jpg (Esri) | imagery date unknown, fetched 2026-12 | roof: one level, 4 joints, 2 hatches |
| view_only/lidar_* (NRCan HRDEM) | 2020 | roof 8.9 m above the ground datum, flat ground |
| Google Street View (view-only) pano eQrdQ_h69Of1vdAI6QuJYQ (51.0772591, -114.1309802), h150 vfov80 | 2014-05 | NW end: blank painted grey block wall, one single steel door, 2 low steps, flat roof with thin coping [seen sv 2014-05] |
| view_only/sv_W_office_2023-05.jpg, sv_W_street_2023-05.jpg, sv_W_hall_2023-05.jpg (Street View) | 2023-05 | whole W face and the W entrance |
| ../../RT/refs/view_only/sv_E_far.png, sv_E_NE.png (UC Geospatial) | 2026-05 | fieldstone SE end over the RT link |
| City of Calgary aerial | 2026-09 | roof, ribs along both long faces |

The 2023 shots replace the 2017-18 KartaView photos for the W face; they show the same building.

## Massing

| Part | Value | Mark |
|---|---|---|
| Footprint | plan floor 01 outline (layout.json), 62.9 x 15.4 m bar, bearing ~150 deg | [plan] |
| E face of the hall part | plan zigzag (0.35 m steps) straightened; steps read as fins | [plan] |
| W junction recess | 0.7-1.0 m deep, 4.8 m long, both floors | [plan] [sat] |
| Floor 02 | 4.3 m | [inferred] |
| Roof membrane | 8.7 m (DSM peak 8.9 m above datum, floor 01 ~0.15 m above datum) | [lidar] |
| Parapet top | 9.15 m, thin cream coping flush with the pilasters | [lidar] [seen] |
| Plinth | walls start at -0.3 m; ground within +-0.1 m on all sides | [lidar] |

## Faces
Remodelled 2026-12-21. Same precast bay as CHE (ribs 0.24 m wide, 0.26 m proud, every ~1.525 m; see CHE/refpack/REFS.md).

### W face, office part
- 19 strips from the W corner: windowless ones (two panels, ledge at z 4.45) alternate with 9 window strips. Window on floor 02
  only, 1.1 x 1.75 m, white frame, horizontal meeting rail; below it a joint at z 3.1 [seen sv_W_office 2023-05].

### W junction recess
- About 1 m deep, 4.75 m wide. Below: glazed doors in light metal frames, thin light canopy at z 3.1, fieldstone returns.
  Above: grey-green cast screen with one wide window (narrow sash over an awning, wide pane) [seen sv_W_hall 2023-05].
  The name sign at the top of the screen is not modelled: the page overlay hides it in the shot.

### W face, hall part
- 19 windowless strips, ledge panels alternating with flat ones that have two joints (z 3.1 and 7.6) [seen sv_W_hall 2023-05].

### NW end (plaza)
- Blank wall, mid-light grey painted concrete block (fine block coursing), no windows, no
  pilasters [seen sv 2014-05]. Thin lighter coping flush with the wall top [seen sv 2014-05].
- Faint horizontal band at ~3.0 m left of the door and a small light above it [seen sv 2014-05]; not modelled.

### E face
- Office part (courtyard, trees): 14 strips, windows on both floors [inferred].
- At the CHG link: party wall, blank quad; only the 1 m above the 8.0 m link roof shows [plan, CHG model].
- Hall part: ribs [seen in the aerial 2026-09], pattern [inferred from the W face].

### SE end
- W of CHE: brown random fieldstone, full height, cream corner rib [seen RT sv_E_far, sv_E_NE 2026-05]. The part behind CHE is flat.

### Roof
- Light grey membrane [lidar, aerial]. Raised joints at 17.0, 28.3, 33.7 (a low wall) and 48.1 m along the bar from the W corner,
  small hatches, stair head 2.7 x 2.9 m by the E corner [aerial 2026-09], 2.2 m high [lidar 2020].

## Materials
`cf_stucco` tinted pale beige (aggregate panels; darker for screens and stair head), `cf_trim_white` (ribs, frames, coping, canopy),
`cf_aggregate` tinted brown (fieldstone), `cf_precast_cream` tinted grey (NW end), `cf_glass_clear`, `cf_mullion_silver`, `cf_roof_grey`.

## Known gaps
- E face: no photo. NW end: newest photo is May 2014 (Street View asked again 2026-12-21, two panos, both 2014).

## Entrances
OSM `entrance=yes` nodes (data/osm_paths.json, ODbL), modelled with `ak.entrance`.
- `ent_NW`: NW end, node (-14.2, 28.1), 0.4 m from the wall at u 4.6. Position [OSM] [seen sv 2014-05] (door at u ~4.7). Look [seen sv 2014-05]: one single steel door ~1.1 m x 2.1 m, light grey leaf and frame, two dark lites (tall upper, small lower), no transom, ~0.1 m reveal, short landing and 2 low steps, no canopy, no rails. Step riser height and exact lite sizes are eyeballed (+-0.05 m). Check: `renders/view_only/cmp_vo_sv_NW.jpg` (never committed), `renders/cmp_ent_NW_before_after.jpg`.
- `ent_W`: junction recess back wall (corridor 111Z), node (-7.4, -4.2) at the wall midpoint. Position [OSM, plan]; look [seen sv_W_hall 2023-05]: three leaves show and a tree hides the rest, four taken [count inferred].
- Not modelled: (-49.8, -29.1) `entrance=main` (>30 m off the footprint), (13.3, -1.0) and (17.6, 1.3) `access=private`, (7.5, -38.3), (11.3, -44.2), (21.9, -25.4) off the footprint (CHE/CHG side).
