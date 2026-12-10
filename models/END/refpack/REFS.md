# END reference pack

Engineering Block D, Schulich School of Engineering, University of Calgary. 1960s block of the
original engineering complex (concrete panelling on Blocks C and D in 1966, UCalgary news). B1 shows
above grade on the N and W, then three storeys F01-F03. Neighbours: ENE abuts the S face (x > -3.2),
ENG and ENC stand against the E face, CCIT's link meets the W face at y -1.3..2.4 (modelled by CCIT).
The N face (parking lot) and the W face (service lane) are the visible ones.

Marks: **[seen]** in a listed photo (all view-only), **[lidar]** NRCan HRDEM, **[sat]** Esri,
**[plan]** UCalgary plans, **[inferred]** deduced, not seen.
Model frame: metres, +X east, +Y north, origin = vertex-mean centroid of OSM way/270493218
(51.080514, -114.132644). Heights here are above END's F01 ledge = N grade + 3.0 = 1114.04 m asl. build() lowers the
model by DZ 1.46, so glb z 0 = the EN F01 viewer base 1115.5 m asl: roof 13.34, N grade -4.46, B1 wall foot -4.76.

## Sources and dates

| File (refs/view_only/) | Date | Viewpoint | Shows |
|---|---|---|---|
| p2_150.jpg, p2_200.jpg | Google pano 2025 | N parking lot, pano B0cEgk7Iw5hjfWV2phLPNA (51.0808419, -114.1326767), looking SSE / SSW | whole N face, B1, NE end at the glass block |
| p1_up.jpg, p1_135.jpg, p1_175.jpg, th1.jpg | Google pano, 2026 watermark | NW service lane, pano wJOEpugwM7OOR1Y1zIKkmg (51.0807897, -114.1329741), looking SSE | NW corner, W face, CCIT link |
| esri/mosaic.jpg | Esri World Imagery z20 (undated, 2020s) | vertical, roofs lean ~3 m east | roof split, units, stains |
| lidar.npz, lidar_heights.txt | HRDEM 1 m, 2020 | | roof level, units, neighbours' heights |

Street View worked through the pano thumbnail endpoint (the interactive viewer rendered black in
headless Chrome). No user photo spheres near END; both panos are Google's own.

## Massing

| Item | Value | Mark |
|---|---|---|
| Footprint | OSM rectangle trimmed to x -13.35..17.33, y -8.50..14.29 (5-8 cm clear of CCIT, ENE, ENG, ENC) | [plan] IoU 0.91-0.94 |
| Roof | 14.8 (membrane 17.8 m over the N wall base, 475 m2 peak) | [lidar] |
| N grade | -3.0: B1 shows ~3.0 m under the F01 ledge, 1/6 of grade-to-top in both panos; B1 walls run to -3.3, the lowest N/W grade | [seen]; [lidar] DTM N -3.0..-3.1, W -2.9..-3.27 |
| Storeys | F01-F03 at 4.93 m (roof / 3); B1 floor ~ -4.5 (half sunk) | [lidar] + [seen] count |
| Parapet | top 15.4; fin heads 0.12 m above it | [seen]; height [inferred] (lidar shows no step) |
| Machine room | x -11.0..-5.9, y -2.9..0.6, 1.3 m | [sat] + [lidar] +1 m |
| Exhaust fan / stack | (1.2, -0.3), base 2.4 x 2.6 x 1.2, stack to 3.8 m over the roof | [lidar] peak +4 m, [sat] |
| Units | (0.5, 8.0) exhaust with stain, (7.0, -0.5), two small | [sat] + [lidar] |
| Roof finish | pale membrane W of x 7.5, grey E of it | [sat] |

## Facades

| Face | Description | Mark |
|---|---|---|
| N F01-F03 | exposed-aggregate tan precast in shallow V bays 3.19 m wide, 0.37 m deep, a smooth light fin (0.25 x 0.42 m) at each valley; F02 bays shifted half a bay, so fins and window pairs stagger storey to storey; one tall narrow window (0.9 x 2.5 m) on each V face, the pair close at the peak; plain fascia over F03 with the fin heads poking up | [seen] both panos, bay pitch [plan] F01 serrations |
| N B1 | warm tan-grey limestone-like block (tint 0.88,0.84,0.76; was cool grey, retinted [seen sv 2023-05]), a few small windows high in the wall, light precast ledge under F01 | [seen sv 2023-05]; window positions approx |
| W | blue horizontally ribbed metal overcladding, full height, thin white reveals at the floor lines; a row of 5 slit windows (F02, y 3-7) and one window on F03 (y ~1) | [seen] 2026 pano; slit positions approx |
| S | x < -3.2 faces a courtyard; ENE covers the rest up to ~11.4 | flat precast with window pairs [inferred], ENE height [lidar] |
| E | hidden by ENG and ENC | plain [inferred] |

## Cmps (view only, `renders/view_only/`)

Render with `ns = runpy.run_path(build.py); ns["main"](render=False); ns["render_views"]()` (drops the
render ground to the N grade so B1 shows).

- `cmp_vo_sv_n.jpg`, `cmp_vo_sv_ne.jpg`: N lot pano. Camera solved from the NW corner fin top and
  F01 ledge (heading/pitch from the thumbnail request, hfov 90): (-5.0, 36.8, -0.6), 3 m from the
  pano lat/lon. Corner, B1 share and bay rhythm match; the render reads ~8 % taller than the photo
  (LiDAR roof kept).
- `cmp_vo_sv_nw.jpg`: NW lane pano, camera (-24.0, 34.2, -1.7), hfov 75. N/W corner, blue W face and
  B1 line up.
- `cmp_vo_top.jpg`: vertical render vs Esri; outline, roof split and units match after the ~3 m lean.
  Esri shows the roof reaching x ~18.8 (OSM 18.3), but LiDAR puts the step up to ENG/ENC at x 17.4-17.9
  (DSM 18.2 at x 16.5, 21 at ~17.7, 23-24 from x 18.5, at y -4..10): the Esri edge is lean/shadow, the
  model keeps x 17.33.
- `cmp_vo_sv_nw.jpg` also sets the W cladding tint: steel navy (photo hue ~211, render ~215).

## Neighbours / shared walls

- In the EN frame (z 0 = 1115.5 m asl) END's roof is 13.34, top 13.94 (before the DZ fix: 14.8 / 15.4); ENE's north wing
  (roof 9.7) is 3.6 m below END, so END's S wall shows above ENE (F03 windows modelled). Rechecked:
  DSM 17.6-17.8 over END's S strip vs 11.9 over ENE's north wing (y -14), 15.4 at x 8 [lidar].
- CCIT link roof ~8.9 at y -1.3..2.4 against END's W face.
- B1 reaches the N and W grade in the viewer (glb z -4.76).

## Known gaps

- No free-licence photo: refs/ has no committable images and no committed cmp.
- Library ribbed metal runs vertical: the W face uses blue-tinted cf_metal_silver plus geometric
  horizontal ribs (hi only).
- Window heights, the S face and the E face are [inferred].

## Entrances

| Entrance | Position | Look |
|---|---|---|
| W, B1 grade, y -2.9 (u 15.9..18.5 on the W wall) | [seen] OSM node (-13.4, -2.9), entrance=yes, no other tags; S of CCIT's link | [inferred] glazed double door with sidelights and a 0.5 m transom, 0.2 m recess, white frame, floor at the W grade (-3.28) |
| S side node (-0.2, -13.1) | OSM entrance=yes, access=permissive | not modelled: 4.6 m S of END's S wall, on ENE's N wing |

No eye-level photo of END exists in refs/ or view_only, so no web search was spent. `renders/cmp_ent_W.jpg`: after (left) | before (right).

## Street View 2023-05 pass (view-only, `refs/view_only/sv_gpu_*.jpg`, 2026-12-10)

- sv_gpu_Nlot_h200: N lot pano B0cEgk7I.. (build.py `vo_sv_n23`, vertical fov 80 = the URL `80y`, camera (-5.0, 36.8)); NW corner, B1 band, 3 storeys, blue W face beyond the corner all line up. [seen sv 2023-05]: N face has NO entrance (B1 has small windows only, bike racks and utility cabinets at its foot).
- sv_gpu_W_h90 / W_h95_fov30: the requested viewpoint (28 m W of END) snapped to a pano in the N lot looking E along END's N face (right side of the frame, oblique). The glass tower with the beige base and brown canopy entrance is the NE glass block (not END): not END's door. The shots show no W face, so the W entrance stays [inferred].
- Fixed: B1 colour cool grey -> warm tan-grey. Matches [seen sv 2023-05]: beige-tan precast, lighter fins, tall dark windows in pairs, parapet band, blue ribbed W cladding (navy).
- Still [inferred]: W entrance look (2 doors, transom, white frame), S face windows, E face, window frame colour.
