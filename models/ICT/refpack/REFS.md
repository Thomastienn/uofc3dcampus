# ICT reference pack

Information and Communication Technology building (ICT), University of Calgary, completed
about 2002. Design team per UCalgary facilities: Stantec Architecture, HOK, Barry Johns
Architecture, BRZ Partnership. Silver aluminium panel cladding, pale-green curtain-wall grid on
the long faces, projecting green glass bays and stair shafts at the stepped N and S ends.

Marks: **[seen]** = visible in a listed photo. **[plan]** = read from `plans/`. **[inferred]** =
deduced, not seen.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/1174102420
(51.0801868, -114.13032). z = 0 is the F01 floor.

## Photos

Committable (`../refs/`, see `../refs/SOURCES.md`):

| File | Author | Licence | Face / viewpoint | Features |
|---|---|---|---|---|
| d138.jpg | Daderot | CC0 | S end plus W face receding left; from the SSW lawn, ground | Silver panel walls, green glass bays at the steps, stair shaft rising above the roof |
| d139.jpg | Daderot | CC0 | S end close-up looking up, E face at right | Sawtooth glass bays, tan ground-face block podium with louvres at lower right (E wedge) |
| d155.jpg | Daderot | CC0 | W face (long) plus S end; from the SW, ground | Curtain grid with silver caps, colonnaded ground storey, 7 window rows above it |
| d157.jpg | Daderot | CC0 | An end face (N or S, not certain) looking up | Silver walls, stacked glass bays |
| badger.jpg | James Badger | CC BY 2.0 | E face over the E lecture wedge; from an upper window to the E, winter | Curtain grid on the E face, curved low podium roof, SE corner silver strip |

View only (`../refs/view_only/`, gitignored, never committed):

| File | Source | Licence | Features |
|---|---|---|---|
| vo_tboake_NorthStair-Ext.jpg, vo_tboake_SouthStair-Ext.jpg, vo_tboake_Solar-Chimney.jpg, vo_tboake_Bookmark.jpg | https://tboake.com/sustain_casestudies/ICT_gallery.html (photos Kate Harrison) | Educational use only | Stair towers with glazing and blue spandrels, red-framed operable windows, solar chimney |
| vo_ucalgary_hero.jpg | https://ucalgary.ca/facilities/buildings-grounds/buildings/information-and-communications | All rights reserved | Long face grid plus a full-glass narrow end bay |
| vo_esri_z19.jpg | Esri World Imagery tiles z19 | Esri terms (view only) | Roof: tower roof with a raised spine, E wedge fan-shaped roof, glazed strip along the wedge's N edge, NW wing roof |

Coverage: W 1 (d155) + view-only. E 1 (badger) + aerial. S 2 (d138, d139). N 0-1 (d157 if it
is N) + tboake. Roof: aerial only (view only).

Searched: Commons (search and Category:Buildings of the University of Calgary), Openverse,
Flickr, UCalgary facilities, tboake.com, web search (architect/award pages had no free photos).

## Plans

`extract_plans.py ICT`: footprint/OSM IoU 0.98 on every level, so placement is good; no
offset correction needed. Floors F01-F07 plus P1 (penthouse) and B1 (S end only).

| Level | Outline [plan] | z used |
|---|---|---|
| B1 | S end of the tower only (y < -14) | not modelled (below z 0) |
| 01 | Whole OSM footprint: tower, W wing, E wedge | 0-5.0 |
| 02 | Tower plus W wing (no E wedge) | 5.0-9.0 |
| 03-07 | Tower: x -22.1..15.1, y -34.4..33.1, stepped N and S ends | 9.0-29.0 |
| P1 | Spine x -8.2..1.2 over the full length, N and S stair cores, SW shaft | 29.0-33.5 |

## Massing and faces

- **Tower** [plan]: 37 x 67 m, long axis N-S, stepped (sawtooth) N and S ends. 7 storeys
  [plan]; F01 5.0 m, F02-F07 4.0 m [inferred: no sections]. Roof 29.0 m plus 1.0 m parapet.
- **Long faces W and E**: curtain grid, pale green glass with silver caps [seen d155, badger].
  Modelled with `glass_pale` tinted pale green.
- **W face ground storey**: F01 is set back about 1.2 m between y -14 and 5.6 behind a
  colonnade [plan, seen d155]. Not modelled as a recess, only darkened [simplified].
- **N and S ends**: silver aluminium panels [seen d138/d139/d157], `metal_panel_h`; E/W-facing
  step returns and short faces are green glass bays, `curtain_green` [seen S end; N end
  [inferred] the same]. Real bays are narrower and partly angled [simplified].
- **Stair shafts** (N and S cores) rise to 35.0 m [seen d138 for the S one; N [inferred]].
- **Penthouse spine** (P1) 4.5 m tall, silver [inferred height and cladding; aerial shows a
  raised strip].
- **W wing**: 2 storeys to 9.0 m [plan], ribbon windows with light panels [inferred: no photo].
- **E lecture wedge**: 1 tall storey, 6.0 m [inferred], tan ground-face block [seen d139,
  badger], glazed N diagonal face [seen aerial]. Its fan-shaped raised theatre roof is not
  modelled [simplified].

## Open questions

- d155 shows 7 window rows above the colonnade storey at the SW corner, one more than F02-F07.
  B1 is probably exposed at the S end on falling ground. The model keeps a flat base at F01.
- Which end d157 shows.
