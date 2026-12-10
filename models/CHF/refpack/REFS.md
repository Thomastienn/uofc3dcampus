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

No newer photo found; no renovation of the CHF exterior is reported, so the 2017-18 photos are
taken as current.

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

### W face, office part (B (-23.78, 23.08) to the junction)
- Warm beige exposed-aggregate precast panels; thin light pilasters (0.3 m wide, 0.25 m deep)
  on 9 bays of ~3.05 m [seen].
- One window per bay on floor 02, 1.2 x 2.0 m (z 5.5-7.5), white frame with a transom, 0.2 m
  reveal [seen]. Floor 01 blank [seen partly, trees].

### W junction recess
- Glazed entrance pair under a dark canopy off corridor 111Z, window above [plan, inferred] (no photo shows it).

### W face, hall part
- Blank aggregate panels between broad fins (0.6 m wide, 0.45 m deep) every ~2.5 m [seen].

### NW end (plaza)
- Blank wall, mid-light grey painted concrete block (fine block coursing), no windows, no
  pilasters [seen sv 2014-05]. Thin lighter coping flush with the wall top [seen sv 2014-05].
- Faint horizontal band at ~3.0 m left of the door and a small light above it [seen sv 2014-05]; not modelled.

### E face
- Office part (courtyard, trees): 7 pilaster bays, windows on both floors [inferred].
- At the CHG link (from (7.9, -1.2) to (1.9, 9.5)): party wall, blank quad; only the 1 m above
  the 8.0 m link roof shows [plan, CHG model].
- Hall part: blank with fins like the W face [plan zigzag, blank inferred].

### SE end
- CHE abuts it 0.35 m away from (11.7, -29.6) to the E corner; first 4.8 m exposed. Blank
  [inferred].

### Roof
- Light grey membrane, one level [lidar, sat]; transverse joints at 16, 32, 35.5 and 50 m along
  the bar from the W corner and two small hatches near (-1.7, 6.6) and (-2.7, 0.2) [sat,
  corrected for the ~2 m NE lean].

## Materials

`cf_aggregate` tinted warm beige (panels, parapet), `cf_precast_cream` (pilasters, fins,
coping, sills), `cf_glass_dark` (windows, entrance), `cf_trim_white` (window transoms),
`cf_trim_dark` (entrance canopy), `cf_roof_grey`, `cf_rooftop_mech` (hatches).

## Known gaps

- E face and SE end not seen in any photo: windows, doors and fins there are inferred.
- NW end seen only in a 2014 Street View shot (oblique wall shade, colour uncertain); the W face of the
  NW part is still known only from the 2018 KartaView photo.
- Floor 02 height and window sill/head heights eyeballed from oblique photos (+-0.3 m).
- Panel joints (horizontal lines on the aggregate panels) not modelled.

## Entrances
OSM `entrance=yes` nodes (data/osm_paths.json, ODbL), modelled with `ak.entrance`.
- `ent_NW`: NW end, node (-14.2, 28.1), 0.4 m from the wall at u 4.6. Position [OSM] [seen sv 2014-05] (door at u ~4.7). Look [seen sv 2014-05]: one single steel door ~1.1 m x 2.1 m, light grey leaf and frame, two dark lites (tall upper, small lower), no transom, ~0.1 m reveal, short landing and 2 low steps, no canopy, no rails. Step riser height and exact lite sizes are eyeballed (+-0.05 m). Check: `renders/view_only/cmp_vo_sv_NW.jpg` (never committed), `renders/cmp_ent_NW_before_after.jpg`.
- `ent_W`: junction recess back wall (corridor 111Z), node (-7.4, -4.2) at the wall midpoint. Position [OSM, plan]; glazed pair under a dark canopy [inferred].
- Not modelled: (-49.8, -29.1) `entrance=main` (>30 m off the footprint), (13.3, -1.0) and (17.6, 1.3) `access=private`, (7.5, -38.3), (11.3, -44.2), (21.9, -25.4) off the footprint (CHE/CHG side).
