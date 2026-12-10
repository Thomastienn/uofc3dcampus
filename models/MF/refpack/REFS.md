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

## Facades

- North face [seen sv 2024-06, pano A9sjjczHvqE7KHnRdNqIoQ, 110 m]: khaki-olive ribbed siding, dark eave trim, wall lamp, low louvred vent, roof ladder [seen].
- Entrance: one single steel door on the north wall beside the wall lamp, 1.2 m wide. OSM has no entrance node
  (osm_doors.py MF lists none); position and look [inferred], no photo of a door. Overpass not queried.
- Roof: air handler with two dark intakes, a second unit, four tall exhaust stacks, one short pipe [seen; positions within about 1 m].
- East, south and west faces: plain tan siding [inferred]. No doors modelled there.
- Siding = cf_ribbed_silver tinted (0.92, 0.86, 0.66), khaki-olive, matched by eye to sv 2024-06 (render vs photo cmp) [seen sv 2024-06]. Roof uses the same [inferred; only edge seen, dark eave trim].
- Rooftop units, tall stacks, wall ladder right of centre of the north face: position/count agree with sv 2024-06 [seen sv 2024-06].
- Still [inferred]: door (not readable at 110 m), E/S/W faces, window absence.

## Known gaps

- Left out: vehicles, stored materials, yard fence, west lower strip.
- Real door count and overhead doors unknown.
