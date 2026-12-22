# MF (Materials Handling) reference notes

Single-storey gable metal shed with roof plant, east of GS. Marks: [seen] in imagery, [lidar], [sat], [plan], [inferred].
Sources: OSM way/652311075 (ODbL); floor plan data/MF.json (UCalgary, outline only); NRCan HRDEM 1 m LiDAR 2020
(refs/view_only/lidar*); Google/Esri satellite zoom 20 and Street View panoramas hqyVfQq4poM5r5qZW0M-uw,
8MYbotBFEyx_lrmUm_12_Q (view-only). No committable photos.

## Massing

| Item | Value | Mark |
|---|---|---|
| Shell | 23.1 x 22.6 m (OSM way is 26.4 x 25.0 m) | [plan, agrees with the aerial roof] |
| Placement | shell centre ~2.4 m east of the OSM way centre (aerial roof and LiDAR plant sit about 2 m east); not geo-registered | [sat, lidar, plan] |
| Eaves | 4.1 m (LiDAR 4.0 W to 4.7 E) | [seen +-0.5 m, lidar] |
| Ridge | 5.25 m, north-south (LiDAR peak 5.3 m at x ~ 2) | [seen +-0.5 m, lidar] |
| Roof plant top | air handler 6.9 m (LiDAR 6.3-7.1 m), second unit 6.4 m, stacks to 8.0 m (LiDAR max 7.2 m: thin stacks under-sampled) | [seen, lidar] |
| LiDAR | ground datum 1112.27 m asl; roof levels 4.9 m (256 m2); 1.5 m / 35 m2 west strip is lower annex or trees, not modelled | [lidar] |

## Remodel 2026-12-21

Sources: Street View N, Jun 2024 (pano A9sjjczHvqE7KHnRdNqIoQ); Street View S, May 2023 (pano WUeIcjq4mZfChKaa7MqdGw, new);
City of Calgary aerial, Sep 2026, 0.093 m/px; floor plan data/MF.json. Photos in refs/view_only/ (not committed).

- Siding: cream-tan sheet, sunlit #BDAE84 [seen S 2023-05], ribs every 0.305 m (0.308 m measured in the S photo). The E and W
  faces carry the same siding [inferred; E seen edge-on 2024-06].
- Dark flashing 0.2 m along the gable slopes and eaves, no dark corner strips [seen N 2024-06, S 2023-05].
- Roof: light grey ribbed sheet #BCBCB0, ribs run down the slope, darker ridge cap, grey walkway from the ladder [seen aerial 2026-09].
  The model has a rib every 0.61 m, half of the real number.
- Roof plant [seen: plan position aerial 2026-09, heights N 2024-06]: white air handler (2.35 x 6.8 m, top 7.1 m) with a dark intake
  hood on its north end, duct box on its east side, three tan boxes north of it (tops 6.4-6.6 m), four stacks (x, y from the shell centre:
  3.75,4.6; 1.5,-2.5; 1.5,-5.8; 1.5,-9.0; tops 8.0-8.3 m), two thin masts. The older model read its stack list in the wrong order and
  drew a 4.8 m wide drum.
- North face: wall lamp, roof ladder, low vent [seen N 2024-06; the vent's louvres are from an older panorama].

## Entrances (OSM has no entrance node)

- The old north door is gone: the 2024 photo shows no door there, and the aerial shows a fenced strip of grass.
- West, y -0.7: single door [inferred] into vestibule 100Z of the floor plan. data/entrances.json has the app's entrance there too.
- West, y 0.4 to 3.1: overhead door [inferred], where the aerial of Sep 2026 shows a truck backed against the wall on a concrete apron.
  Its height (3.1 m), colour and panel joints are guesses.

## Known gaps

- Left out: vehicles, stored materials, yard fence, west lower strip.
- West and east faces are in no photo; the look of both west doors is unknown. The lower part of the south face is hidden by vehicles.
