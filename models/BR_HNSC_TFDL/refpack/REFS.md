# BR_HNSC_TFDL reference pack

Enclosed glazed pedway from the Taylor Family Digital Library (TFDL) level 02 to Hunter Student
Commons (HNSC, on the site of the old MacKimmie Block). OSM way/95030944: building=bridge,
building:min_level=1, building:levels=2, min_height=8, height=12, layer=2.

## Sources

| File | Source | Licence | View | Shows |
|---|---|---|---|---|
| ../refs/ref1_daderot.jpg | Commons, Daderot, DSC00189 (same photo as TFDL ref1) | CC0 | TFDL from the N, ground | Pedway at the left edge, seen end-on from the N |
| ../refs/ref1_daderot_crop.jpg | crop of the same photo (left, lower part) | CC0 | same | Pedway glazing and deck edge |
| ../refs/view_only/vo_esri_sat.jpg | Esri World Imagery, 60 m square | proprietary, view only | vertical | Roof outline, light edge, width |
| refpack/osm.json | OpenStreetMap way/95030944 | ODbL | | Footprint, min_height, height |

Committed renders: renders/overview.jpg (with TFDL and HNSC as context), renders/cmp_ref1_daderot.jpg
(camera borrowed from TFDL's ref1 fit and moved into this frame, not refitted: framing is approximate).

## Massing

- Footprint = OSM ring, 3.9-4.0 m wide, 29 m long, ENE from the TFDL E face to the HNSC SW face [osm].
  Both OSM ends lie on the neighbour walls (rays on TFDL.glb / HNSC.glb hit within 0.1 m); each
  end runs 0.25 m on, into the wall. Ends are open (no end walls).
- Deck z 8.5 = TFDL level 02 floor (TFDL frame z 6.5, TFDL REFS: podium 13 m for 01-02; the TFDL
  02 plan shows the pedway leaving the E face) [plan]. Soffit 0.6 m lower, z 7.9 = 7.9 m over
  the viewer ground (OSM min_height 8) [osm]. Roof z 12.0 = OSM height 12 [osm].
- Real ground under it (NRCan HRDEM 1 m DTM): 1106.8-1109.5 m ASL, i.e. 4-7 m below the soffit.
- HNSC end: the deck is at HNSC frame z 8.5, between its F2 (5.6) and F3 (10.2) floor lines. HNSC's
  storey heights come from a photo fit; one of the two models is off by about 3 m here [inferred].

## Faces

- Long faces: full-height dark blue-grey reflective glazing with vertical mullions, a darker
  lower band [seen ref1 crop] -> curtain_grey tinted cool. Dark deck edge band under the glass
  [seen ref1 crop]. Thin light coping [seen ref1 crop, Esri light edge].
- Roof: grey membrane [seen Esri]. Soffit grey [inferred].
- No columns are visible in the Esri image; none modelled [inferred].

## How z = 0 is set

The viewer stands every model at `baseY(code)` (viewer/src/main.ts): the building's ground-floor
height from `data/terrain.json` `buildings`, or, for codes not in that table (all `BR_*`), the
terrain height at the model origin (viewer/src/map/terrain.ts `y()`, 16 m grid). So in this model
z = 0 is the viewer terrain at the origin, `G0` in build.py (a port of `y()`), and every
neighbour level is converted with that neighbour's own base: z = base(code) + z_local - G0.
The deck therefore meets the neighbour floors exactly as the viewer draws them. If
`data/terrain.json` is regenerated, rebuild this model (build.py reads it at build time).
