# LSIH reference pack

Life Sciences Innovation Hub, University Research Park, 3655 36 St NW, Calgary. Built for Shell
Canada as the Shell Technology Centre Calgary (research labs and pilot plants). Passed to the
University of Calgary in 2018, opened as the hub in 2019 (Innovate Calgary). About 127 000 sq ft.
Architect unknown. No exterior renovation found after 2019; the Jul 2026 Street View matches the
2019 news photos.

Marks: **[seen]** = visible in a listed photo or Street View pano. **[lidar]** = NRCan HRDEM 1 m
(2020). **[aerial]** = City of Calgary aerial, Sep 2026. **[plan]** = UCalgary floor plans. **[inferred]** = deduced.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/33531167
(51.0846849, -114.1399851). z = 0 = floor 01 = LiDAR datum + 1.0 m (1109.99 m asl). The ground is
+0.5 (S) to +1.0 (N) above the datum, so walls start at z = -0.6.

## Sources (all view only: `../refs/view_only/`, gitignored, credits in `../refs/SOURCES.md`)

| File | What | Date |
|---|---|---|
| City of Calgary / EagleView aerial, 0.094 m/px (local/remodel/audit/aerial/LSIH.jpg, main checkout) | every roof, penthouse, dock, patio | 16-18 Sep 2026 |
| uc_2645.jpg | UCalgary news photo from the N: N wing, bar NE face, wing W end, W lobe N face | Nov 2018 |
| uc_2638.jpg, uc_2634b.jpg | same series from the NE: N wing, bar NE face, rack screen | Nov 2018 |
| lidar.npz, lidar.png, lidar_heights.txt | heights | 2020 |
| floor plans F01-F04 (floorplans/LSIH.pdf) | glass wall, piers, doors, blank walls | 2020 |
| sv_ne*.png, sv_e*.png (not on disk; Google no longer serves the panos, tried again 2026-12-21) | bar NE face, N wing, stacks, E end | Jul 2026 |

The 2018 photos are the newest that show a wall in detail. The aerial of 2026 shows the same massing, coping
lines and penthouse, and the notes of the Jul 2026 panos found no change, so the walls follow them.
View cameras `uc_2634b` and `uc_2645` are solved from the building corners (a few px of error); heights of the
bays, ribbons and copings are measured on both photos through them and agree within 0.1-0.2 m.

No free-licence (CC0 / CC BY / CC BY-SA / PD) photo exists, so nothing is committed under `refs/`.
No photo shows the S, SW and W faces: trees and parking lots hide them from every public road.

## Plans and placement

- Footprint: OSM way/33531167 (4 394 m2); the F01 plan fits it [plan].
- F02-F04 are raster only: scaled 0.96 and shifted (+1.0, +3.5) m onto OSM, their linework gives
  `plans/upper_rings.json`: F02 2 670 m2, F03 2 065 m2, F04 645 m2 (penthouse outline, redrawn from the aerial).
- build.py splits the footprint by hand into bar / N wing / W lobe / S block / E strip / high bay /
  dock along the F02/F03 outlines, snapped to OSM and the LiDAR steps.

## Massing (z above floor 01)

| Part | Floors | Roof / coping z | Source |
|---|---|---|---|
| S lab block, E strip | 1 | 4.5 / 5.1 | [lidar] 5.5 peak (752 m2) |
| N wing (Shell Atrium), W rounded lobe | 2 | 9.2 / 9.6 | [lidar] 10.3 peak; [seen uc_2645] |
| Central NW-SE bar | 3 | 14.2 / 15.4 | [lidar] 15.3 peak; coping measured 15.5-15.6 on both photos |
| High bay on the S block | tall 1 | 9.9 / 10.4 | [lidar] grid 10.7 |
| Truck dock S of the high bay | - | open, walls 3.0 | [aerial] a truck stands in it; [lidar] walls 2-3 m |
| Penthouse on the bar (F04) | 1 | 17.3 / 17.7 | [lidar] 18.4 flat; outline [aerial] checked on the LiDAR |
| Steel rack on the penthouse | - | screen 18.2-19.5 | [seen uc_2634b]; same height from its shadow in the aerial |
| Three large fans in the rack | - | 21.0 | [aerial]; height from the Jul 2026 pano |

- Floor-to-floor 4.6 m [lidar]. Ribbon per storey: black panel 0.9-1.35, glass 1.35-2.7 above each floor
  [measured uc_2645, uc_2634b].
- The LiDAR of 2020 has a mass up to z 21.7 at the W end of the rack, and uc_2645 (2018) a dark box there. The
  shadow in the 2026 aerial is as long there as elsewhere: it is gone, so it is not modelled.

## Faces

- N wing E / NE / N faces [seen uc_2634b, uc_2645; plan F01, F02]: 2.6 m of plain brick on 0.85 m piers about 5 m
  apart. The three corners have no pier: a bay turns each. In every bay a window (z 5.6-7.0) over a balcony front
  of dark ribbed metal (4.15-5.15), ends cut at 45 degrees, black underside sloping back to z 3.2. The ground
  floor is an open colonnade, the glass wall of the lobby stands 2.5-5 m behind it (line from plan F01).
- N wing N face W of the colonnade: brick, a small and a wide window upstairs, an exit door below [seen uc_2645;
  the middle is behind a tree].
- Bar NE face: red-brown brick, one ribbon per storey, 3.5 m of brick above the top one [seen both photos].
- W lobe N face: ribbons start 2.6 m from the bar [seen uc_2645]. Curved face: ribbons [plan].
- E strip: blank brick [seen uc_2645 N face; plan F01 and aerial: a screen wall in front].
- S lab block, floor 01 [plan F01]: long window to the W, short windows and a double door to the S, blank walls at
  the loading platform. High bay: blank, overhead door in the dock, double door beside it.
- Bar SW, S and E faces: ribbons as on the NE face [inferred, plan F02 shows glass there]; floor 01 of the
  S and E faces follows plan F01.
- Roofs [aerial Sep 2026]: warm light grey (179, 173, 159), the lab block E of its seam a little lighter; pyramid
  skylights, vents and units each where the aerial shows them, heights [inferred] 0.5-2 m; four rows of solar panels
  S of the rack; no railing on the N wing (the earlier model had one).
- W patio: free-standing slatted shade 11.5 x 3 m [aerial], height 2.8 m [inferred].
- Colours: brick tinted towards (157, 96, 92) [uc_2638], glass dark grey.

## Known gaps

- The mottled bright patches of the lab roof are one flat colour.
- Planting slot behind the E screen wall, steel stair and pipes E of the lab block, small plant shed W of it:
  not modelled. Signage and the flag pole: not modelled.

## Entrances

- Main (Shell Atrium): double glass doors in a glass vestibule behind the middle bay of the N wing NE face [seen
  uc_2638; position plan F01, vestibule outer line (2.15, 36.6)-(0.85, 38.5)]. No steps, no canopy other than the
  overhang. Render `renders/cmp_ent_ne.jpg` (before | after).
- Exit doors [plan F01], leaves [inferred]: N face of the wing (single, also a dark opening in uc_2645), S face of
  the lab block, S face of the E block, S face of the high bay (double).

## Changes 2026-12-21

N wing rebuilt from flat 3.8 m bays to the real colonnade; entrance moved from the corner bay to the middle bay;
ribbons got their black panel; bar coping raised 0.5 m; penthouse became a closed storey with the rack, fans and
solar panels on it instead of an open well with 14 boxes; roof objects placed one by one; truck dock opened; roofs
warm grey instead of blue grey.
