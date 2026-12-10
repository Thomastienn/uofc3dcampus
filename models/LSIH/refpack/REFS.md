# LSIH reference pack

Life Sciences Innovation Hub, University Research Park, 3655 36 St NW, Calgary. Built for Shell
Canada as the Shell Technology Centre Calgary (research labs and pilot plants). Passed to the
University of Calgary in 2018, opened as the hub in 2019 (Innovate Calgary). About 127 000 sq ft.
Architect unknown. No exterior renovation found after 2019; the Jul 2026 Street View matches the
2019 news photos.

Marks: **[seen]** = visible in a listed photo or Street View pano. **[lidar]** = NRCan HRDEM 1 m
(2020). **[sat]** = Esri World Imagery. **[plan]** = UCalgary floor plans. **[inferred]** = deduced.

Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/33531167
(51.0846849, -114.1399851). z = 0 = floor 01 = LiDAR datum + 1.0 m (1109.99 m asl). The ground is
+0.5 (S) to +1.0 (N) above the datum, so walls start at z = -0.6.

## Sources (all view only: `../refs/view_only/`, gitignored, credits in `../refs/SOURCES.md`)

| File | What | Date |
|---|---|---|
| sv_ne.png, sv_ne_z.png | Google Street View car pano at (72.6, 69.3), 36 St NW / Research Way, looking SW: bar NE face, N wing, penthouse screen, stacks | Jul 2026 |
| sv_n.png, sv_w.png | same pano, other headings (roads, trees) | Jul 2026 |
| sv_e*.png, sv_se.png | Google Street View car pano at (72.1, 0.4) on 36 St NW, looking W: bar E end, E strip, partly behind trees | Jul 2026 |
| esri_z19.png | roof layout and colour | Esri imagery, undated |
| lidar.npz, lidar.png, lidar_heights.txt | heights | 2020 |

No free-licence (CC0 / CC BY / CC BY-SA / PD) photo exists, so nothing is committed under `refs/`
and there are no committable cmps. Trees and parking lots hide the S, SW and W faces from every
public road; no photo or pano shows them.

View-only cmps: `../renders/view_only/cmp_sv_ne_z.jpg` (best), `cmp_sv_ne.jpg`, `cmp_sv_e_265.jpg`.
Cameras are `ak.sv_cam` at the pano positions (z = LiDAR ground + 2.5 m, shifted to the model z).
sv_ne_z uses the URL vfov 30 and lines up within a few px (N wing piers, stacks, bar coping).

## Plans and placement

- Footprint: OSM way/33531167 (4 394 m2); the F01 plan fits it [plan].
- F02-F04 are raster only: scaled 0.96 and shifted (+1.0, +3.5) m onto OSM, their linework gives
  `plans/upper_rings.json`: F02 2 670 m2, F03 2 065 m2, F04 645 m2 (mechanical well outline).
- build.py splits the footprint by hand into bar / N wing / W lobe / S block / E strip / high bay /
  dock along the F02/F03 outlines, snapped to OSM and the LiDAR steps.

## Massing (z above floor 01)

| Part | Floors | Roof / coping z | Source |
|---|---|---|---|
| S lab block, E strip | 1 | 4.5 / 5.1 | [lidar] 5.5 peak (752 m2); gravel [sat] |
| N wing (Shell Atrium), W rounded lobe | 2 | 9.2 / 9.6-9.9 | [lidar] 10.3 peak; [seen sv_ne_z] |
| Central NW-SE bar | 3 | 13.9 / 14.9 | [lidar] 15.3 peak, coping ridge 14.5; [seen] |
| High bay on the S block | tall 1 | 9.9 / 10.4 | [lidar] grid 10.7 |
| S loading dock | 1 | 3.0 / 3.3 | [lidar] grid 1.8-2.7; [sat] |
| Mechanical well on the bar (F04) | - | screen 18.3, units 17.4 | [lidar] ridge 18.9, peak 17.5 (248 m2); [seen sv_ne_z] |
| Three exhaust stacks mid-well | - | 21.0 | [seen sv_ne_z] ~2.4 m over the screen; hollow, so the DSM misses them |

- Floor-to-floor 4.6 m (decks 4.5 / 9.3 / 14.3 in the LiDAR) [lidar].
- One ribbon window per storey, sill 1.0, head 2.7 above each floor [seen sv_e_265].
- The LiDAR shows a mass up to z 22.7 at (-25..-11, 9..18), the NW end of the well. The Jul 2026
  pano should show it over the screen and does not, so it is not modelled (removed after 2020?).

## Faces

- Bar NE face: red-brown brick, one dark ribbon per storey, deep brick band to the coping, dark
  ribbed screen and stacks visible above [seen sv_ne_z, Jul 2026].
- N wing E / NE / N faces: two-storey brick piers (~3.8 m bays, 1.0 m wide), dark glazing recessed
  1.2 m with a dark spandrel at floor 2, brick fascia to the coping, roof railing [seen sv_ne_z].
  N face bay count [inferred].
- Bar E end and E strip: brick, ribbon per storey, one-storey strip in front [seen sv_e_265, trees].
- Bar SW face, W lobe, S block, high bay, dock and every S / W face: same brick and ribbons
  [inferred, no photo]. High bay blank with an overhead door on its S face [inferred].
- Roofs: light grey membrane on the bar, N wing and W lobe; gravel with small vents on the S block
  [sat]. Mechanical well: dark vertical-rib screen, open well with units and three stacks [sat, seen].
- Colours: brick tinted muted red-brown, glass dark grey [seen]; roofs tinted cool grey [sat].

## Known gaps

- Bar NE face: the pano shows ~1 m more brick between the top ribbon and the coping than the
  model. The E face matches, so all faces keep one ribbon level.
- Bar E face: the 1.5 m jog at (41.5, -11.4) splits the ribbon in two; the pano reads it as one run.
- Signage and the flag pole are not modelled.

## Entrances

- Main (Shell Atrium): corner bay of the N wing NE face (low-u end, next to the E face), under a dark
  projecting fascia [seen uc_2645, uc_2638, uc_2634b: UCalgary 2018 photos, view-only]. Bay is +-1
  [inferred]. Double glass doors, dark transom, 0.3 m recess, push-button post, no steps, no canopy
  [inferred]: leaves, transom and opener are not resolvable in any photo. No OSM entrance node within
  30 m. Other entrances: none known. Render: `renders/cmp_ent_ne.jpg` (before | after).
- N wing upper storey: dark window band behind a dark projecting fascia (0.7 m deep) [seen uc_2645].
  Chamfered/curved corner bay of the photos is not modelled [inferred as square].
- Colours re-checked against uc_2638 / uc_2645: brick, dark ribbons, dark penthouse screen match [seen].
- Street View Oct 2025 TMC path pano 149 m N (sv_N_h175, view cam `sv_N_h175`): only a brick/dark-band
  sliver behind trees; no check possible. Jul 2026 panos are gone.
