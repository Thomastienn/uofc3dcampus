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
| (not kept) | Esri World Imagery, 60 m square, checked 2026-12 | proprietary, view only | Roof strip runs on to the CHC wing face, ~4 m past the OSM end |
| refpack/osm.json | OpenStreetMap way/35961865 | ODbL | Footprint, axis |

No committable photo found (Commons geosearch 200 m: none of the pedway).

## Massing

- Starts on the SW end edge of MFH's half (flush; that end wall is then hidden) and runs on along
  the MFH pedway axis [MFH]. The N long edge stops 0.1 m inside the NE face of the CHC
  lecture-theatre wing, the S edge 0.1 m inside the small bump at the wing's E end (CHC WING
  outline) [measured on the models]. The far end between those points is closed: it stands
  0-0.7 m in front of the wing face (small pocket seen only from above) and above the wing roof.
- The CHC wing face lies about 4 m past the OSM Craigie Hall end, and the Esri aerial shows the
  bridge roof running on to that face [seen Esri]: the OSM way is short, CHC is not moved. The wing
  face, not the OSM end, sets the length (12.6 m on the N edge, 8.2 m on the S edge).
- Levels from MFH's half: soffit MFH z 5.0, deck MFH 02 z 6.0, roof MFH z 11.1 [lidar: DSM
  11.0-11.3 m along the whole bridge; City 3D rooftop 1116.89 m = MFH z 11.09]. In the viewer
  CHC's F02 floor (data/layout.json) is 0.9 m higher than the deck [CHC, MFH]: not shown, the
  step is inside CHC. The real step is unknown. The CHC wing roof is 1113.0 m [lidar], so
  the closed far end stands ~3.5 m above it.
- Deck 6.0 m over the viewer ground at the origin; real ground under it 1106.1-1108.5 m ASL
  (1 m DTM).

## Faces

Both halves use `ped_face()` and `PED_WIN` in models/MFH/build.py, so windows run on across the joint.

- **S face** [seen view_only/sv_SE_zoom.png, Sep 2026]: from MFH 2.6 m of brick, two ribbon windows 4.7 and 4.85 m wide with
  a 0.85 m brick pier between, 0.3 m of brick, then a 0.8 m full-height glazed bay at the CHC wall. Each window: 4 lights,
  pale frames, a transom, a pale blue-green panel in the lowest third, white steel diagonals behind the glass. Glass:
  cf_glass_skylight, lighter than MFH's, as sky shows through the bridge; the photo is sunlit, the render has this face in shade.
- **N face** [seen models/MFH/refs/view_only/sv_NW.png, Sep 2026]: three such windows, about 4.5 m wide with 1 m piers.
- **Below**: concrete beam 1.9 m deep (soffit 5.0 to 6.9 in MFH heights), 0.12 m proud of the brick, on one pier 1.3 m wide
  3 m from the CHC wall [seen sv_SE_zoom, models/CHC/refs/view_only/sv_wing_ramp_D200.png]; the pier's depth across the deck [inferred].
  Brick starts at 6.9 and window rows match MFH's F02 (7.0 to 9.65).
- **Roof**: narrow grey-beige gravel strip [seen City aerial, Sep 2026].
- No entrances: enclosed pedway, no exterior door [seen sv SE 2026-09]. Check cam `sv_SE` (view only,
  renders/view_only/) matches the pedway layout; surroundings differ (pano position approximate).
- Not seen: the ends and the deck interior.
- Shut far end against the CHC wing: plain brick [unseen, no windows invented].

## How z = 0 is set

The viewer stands every model at `baseY(code)` (viewer/src/main.ts): the building's ground-floor
height from `data/terrain.json` `buildings`, or, for codes not in that table (all `BR_*`), the
terrain height at the model origin (viewer/src/map/ground/terrain.ts `y()`, 16 m grid). So in this model
z = 0 is the viewer terrain at the origin, `G0` in build.py (a port of `y()`), and every
neighbour level is converted with that neighbour's own base: z = base(code) + z_local - G0.
The deck therefore meets the neighbour floors exactly as the viewer draws them. If
`data/terrain.json` is regenerated, rebuild this model (build.py reads it at build time).
