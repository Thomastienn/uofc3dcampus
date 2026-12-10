# SS (Social Sciences) reference pack

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/4973042
(51.0791267, -114.1270153). z = 0 = NRCan HRDEM LiDAR datum 1106.58 m ASL = E-side grade, where the
lowest window row starts (the old model used 1108.0 m, the W plaza). Tags: [seen] photo or Street
View, [lidar] NRCan HRDEM 1 m (2020), [sat] Esri World Imagery, [plan] UCalgary floor plans,
[text] news article, [inferred] deduced, not seen.

## Sources and dates

- Street View (Google, "UC Geospatial" campus capture, Jun-Jul 2026): E face from the east (sv_e),
  E face close at the N end (sv_ne), SE corner and S base (sv_se), S end PV wall (sv_s). No pano
  shows the N end; the other campus panos found are interiors. View-only.
- Wikimedia Commons photos by Jgcab (CC BY-SA 4.0), pre-2023: ref1 (W face from the podium), ref2
  (W face from the plaza), ref3 (N end + W face from Mathematical Sciences), ref4 (S base), ref5
  (window grid detail).
- Esri World Imagery z19 tile (date unknown, after 2023: PV strips visible on the S end): roof.
- NRCan HRDEM 1 m DSM/DTM (2020): every height below.
- CBC 2023-01, The Gauntlet 2023-03, construction profile 2024-11: S end PV wall (1,100 m2),
  N end "architectural metal panels resembling the PV".

## Massing

| Part | Plan | z (m) | Tag |
|---|---|---|---|
| Tower | 23.4 x 56.7 m rectangle, long axis NNW-SSE (plans 02-13, IoU 0.92 with OSM) | 0 - 61.3 roof, parapet 62.3 | [plan] [lidar] |
| N penthouse | 14 x 15 m, flush with the N end, 5-19 m from the W face | 61.3 - 67.5, fans to ~69.8 | [lidar] [sat] |
| S roof strip | 3.4 m x full width at the S end (plan 14 S strip) | 61.3 - 63.3 | [plan] [lidar] |
| Roof unit | 3 x 3 m, 19-21 m from the N end | to 63.2 | [lidar] |
| W podium | plan 01 polygon, E edge on the tower W face, stops 2.8 m short of the N end | roof 8.4, parapet 9.1 | [plan] [lidar] |

Storeys: 14 window rows on the E face (B1 at E grade, 01, 02-13; plan 14 is the penthouse), 4.3 m
each from z 0.3, top frame row ends at 60.5 [plan + lidar; row count seen ~14 in sv_e]. W face:
12 rows above the podium [seen ref1: 12 + a partial row]. Ground: E/N/S +0.0-0.8, W plaza +2.2
[lidar].

## Faces

- E and W (long faces): precast egg-crate, 15 bays between two solid end blades (~4.2 m) [seen
  sv_e, ref2]; bay 3.22 m. Each bay: one deep-set opening (~2.4 x 3.05 m, reveal 0.4) with light
  frame and centre mullion (paired windows), joints between frames [seen ref1, ref5, sv_ne].
  Precast cream-grey; glass dark grey [seen]. E ground row at grade; door in the first bay next to
  the SE blade [seen sv_se]. Blades: cream panels (SE blade has new smooth panels, sv_se; NW blade
  was exposed aggregate in ref1) [seen].
- S end: dark PV panels in ~9 vertical strips with light joints, z 7 to the coping, cream corner
  strips [seen sv_s, sv_se, Jul 2026]. Base: weathering-steel (corten) panels to ~7 m [seen sv_se;
  height estimated].
- N end: dark metal panels like the S PV [text; look inferred, no current photo]. Base: cream wall
  with a glazed door in the middle [plan recess; look inferred]. The N base is enclosed by the Science
  Theatres podium (ST OSM footprint shares the N wall; DSM 9.0-9.1 m over the strip 3-14 m N of it
  [lidar]): no outdoor canopy.
- Podium: concrete base below the plaza level, glazing 2.2-6.4, deep concrete fascia to 9.1 [seen
  ref1; heights from lidar, split inferred]. "SCIENCES" sign not modelled (no text).
- Roof: light grey membrane [sat]; penthouse walls cream [seen ref3, sat].

## Known gaps

- Glazed pedestrian bridge off the S/SW (sv_se, sat) and the link to Science Theatres on the N are
  outside the OSM footprint: not modelled.
- Window rows on the E face could be 15 (sv_e is hard to count); 14 follows the plans.
- Penthouse extent is from 4 m LiDAR cells: +-1 m.
- ref1 camera: all fit points lie on the W face, fitted at a fixed 39 mm lens, rms ~7 px.
- Street View camera at the S end pano did not line up with the screenshot (pano position or fov
  off): used by eye only.

## Entrances (ak.entrance)

Source: OSM entrance nodes (data/osm_paths.json) within ~30 m of the footprint; no eye-level photo is
committed. Camera views: renders/ent_E, ent_W; view-only renders/view_only/sv_e0. Before/after: renders/cmp_ent_E_before_after.jpg.

| Where | OSM tags | Position | Look |
|---|---|---|---|
| E face bay 0 (u 4.6-7.0, beside the SE blade), grade | entrance=yes, door=double, access=permissive, level 0 | [seen] sv_se (view-only) + node | [inferred]: 2 glazed leaves, dark frame, transom |
| E face bay 12 (u 43.3-45.7), grade | entrance=yes, access=permissive, level 0 | [inferred] from node (2.6 m off the wall) | [inferred]: copy of bay 0 |
| Podium W side (wall (-28.1, 8.5)-(-18.2, 5.7), u 3.5-7.5), plaza level | entrance=yes, door=hinged, access=permissive, level 1 | [inferred] from node | [inferred]: 2 leaves, dark storefront in the glazing line, no canopy |

Skipped: OSM nodes with access=private or entrance=service/trapdoor on the E face, nodes 23+ m off the
building (N end, SE), and the S-end node (no wall).
