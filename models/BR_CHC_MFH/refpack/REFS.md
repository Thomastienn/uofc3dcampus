# BR_CHC_MFH reference pack

Level-02 pedway between Murray Fraser Hall (MFH) and Craigie Hall block C (CHC). OSM
way/35961865: building=bridge, building:min_level=1, building:levels=2, layer=2.

**MFH already models the NE part** (models/MFH/build.py `PED`, from the City of Calgary 3D
outline, struct 4897). CHC models nothing of it (CHC meta: "MFH owns the level-02 pedway"), which
left a 7-8 m gap. This model fills that gap.

## Sources

| File | Source | Licence | Shows |
|---|---|---|---|
| ../refs/view_only/vo_esri_sat.jpg | Esri World Imagery, 40 m square | proprietary, view only | Pedway roof with a brick-red parapet edge, CHC wing below |
| refpack/osm.json | OpenStreetMap way/35961865 | ODbL | Footprint, axis |

No committable photo found (Commons geosearch 200 m: none of the pedway).

## Massing

- Starts on the SW end edge of MFH's half (flush; that end wall is then hidden) and runs on along
  the MFH pedway axis [MFH]. The N long edge stops 0.1 m inside the NE face of the CHC
  lecture-theatre wing, the S edge 0.1 m inside the small bump at the wing's E end (CHC WING
  outline) [measured on the models]. The far end between those points is closed: it stands
  0-0.7 m in front of the wing face (small pocket seen only from above) and above the wing roof.
- The CHC model sits about 3-4 m SE of where OSM puts the Craigie Hall end of the bridge, so the
  CHC wing face, not the OSM end, sets the length (12.6 m on the N edge, 8.2 m on the S edge).
- Levels from MFH's half: soffit MFH z 5.0, deck MFH 02 z 6.0, roof MFH z 11.1 [lidar: DSM
  11.0-11.3 m along the whole bridge; City 3D rooftop 1116.89 m = MFH z 11.09]. In the viewer
  CHC's F02 floor is 1.25 m higher than the deck (CHC z 4.35 on base -0.6 vs MFH 6.0 on base
  -3.5) [CHC, MFH]: not shown, the step is inside CHC. The CHC wing roof is 1113.0 m [lidar], so
  the closed far end stands ~3.5 m above it.
- Deck 6.0 m over the viewer ground at the origin; real ground under it 1106.1-1108.5 m ASL
  (1 m DTM).

## Faces

- Concrete slab edge, then salmon brick (1 m) / large windows / brick (1.5 m), as MFH's half [MFH: seen
  KartaView 131275065]; brick-red edge in the Esri image [seen Esri].
- Roof: membrane [seen Esri, MFH]. Soffit concrete [inferred].

## How z = 0 is set

The viewer stands every model at `baseY(code)` (viewer/src/main.ts): the building's ground-floor
height from `data/terrain.json` `buildings`, or, for codes not in that table (all `BR_*`), the
terrain height at the model origin (viewer/src/map/terrain.ts `y()`, 16 m grid). So in this model
z = 0 is the viewer terrain at the origin, `G0` in build.py (a port of `y()`), and every
neighbour level is converted with that neighbour's own base: z = base(code) + z_local - G0.
The deck therefore meets the neighbour floors exactly as the viewer draws them. If
`data/terrain.json` is regenerated, rebuild this model (build.py reads it at build time).
