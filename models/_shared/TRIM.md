# Shared facade trim sheet

Campus-wide texture set for mobile building models: one material, one draw call per
building. Generated procedurally by `make_trim.py` (numpy + PIL). It contains no photo pixels.

    python3 models/_shared/make_trim.py

**v2 (current):** the sheet grew from 1024 x 1024 to 1024 x 2048. Rows 0-1023 hold the v1
tiles at their v1 pixel rects with the same pixels (`neutral` took the free rows 944-959);
the new tiles fill rows 1024-2047. UVs are fractions of the sheet height, so every V value
halved: a glb built against v1 must be re-exported. Build with `models/_tools/modelkit.py`, which reads
the JSON, so UVs are never hard-coded.

| File | Size | Content |
|---|---|---|
| `facade_trim.webp` | 1024 x 2048, lossy q90 (~165 KB) | base colour (sRGB) |
| `facade_trim_mr.webp` | 256 x 512, lossless | glTF metallic-roughness (G = roughness, B = metallic), one value per tile; window pixels of mixed tiles get 0.5 / 0.1 |
| `facade_trim.json` | | the tables below, machine-readable. Build scripts read this file, so do not hard-code UVs |

## How to map faces

- Each tile is a **full-width horizontal strip**. U repeats (wrapS = REPEAT). V must stay
  inside the strip: keep about 1.5 px off its edges.
- Map U at real scale: `U = along_wall_m / width_m`, measured from a fixed wall origin so that
  mullions line up across quads. Subtract an integer per quad to keep U small, because Draco
  quantizes UVs over the whole range.
- Map V so that the strip covers `height_m` (one storey for the glass and panel tiles). For
  stackable tiles (`cream_precast`, `louvres`), emit one quad per `height_m`. Tiles without
  horizontal detail (`ribbed_metal`, `roof_membrane`, `mesh_screen`, `dark_band`) can stretch.
- Planar roofs: `U = x / width_m`, with V spread across the strip over the roof's y-range.
  `roof_membrane` only has seams along U.
- **Swatches:** put every UV of the face at the swatch centre.
- Use vertex colour (COLOR_0, multiplied in) for per-pane tint jitter and for re-tinting.
  For example, `cream_precast` x 0.8 gives grey precast, and `ribbed_metal` x 0.3 gives a dark
  slat screen. A tint can only darken a tile.
- glTF material: `baseColorTexture` = facade_trim, `metallicRoughnessTexture` =
  facade_trim_mr, both factors 1, opaque, `EXT_texture_webp`. Glass is opaque and gets its
  reflections from the env map through low roughness and some metallic.

UV origin below is glTF (v = 0 at the image top). In Blender, use `v_blender = 1 - v`.

### v1 tiles (TFDL)

| Tile | px rect (x, y, w, h) | V range (glTF) | metres across x strip | metallic / roughness | Purpose |
|---|---|---|---|---|---|
| `glass_blue` | (0, 0, 1024, 112) | 0.0000-0.0547 | 7.0 x 4.3 | 0.55 / 0.08 | blue vision glass, 1.75 m mullions, dark spandrel at the floor, transom; one storey |
| `glass_pale` | (0, 112, 1024, 112) | 0.0547-0.1094 | 7.0 x 4.3 | 0.55 / 0.1 | pale/grey vision glass, same grid as glass_blue; one storey |
| `panel_white` | (0, 224, 1024, 112) | 0.1094-0.1641 | 7.0 x 4.3 | 0.05 / 0.35 | white opaque panel (back-painted glass / composite), 1.75 m joints, 3 panels per storey |
| `curtain_clear` | (0, 336, 1024, 112) | 0.1641-0.2188 | 6.0 x 6.5 | 0.6 / 0.06 | clear curtain wall, 1.5 m mullion caps, transom at mid storey, dark slab band at top; one tall storey |
| `cream_precast` | (0, 448, 1024, 96) | 0.2188-0.2656 | 6.0 x 3.0 | 0.0 / 0.85 | smooth cream precast, 3 x 1.5 m joints; stack quads every 3 m. Tint by vertex colour for grey precast |
| `mesh_screen` | (0, 544, 1024, 112) | 0.2656-0.3203 | 6.0 x 8.5 | 0.8 / 0.45 | woven stainless mesh screen, 6 m bays with a dark joint at u = 0; stretch over the screen height |
| `ribbed_metal` | (0, 656, 1024, 64) | 0.3203-0.3516 | 2.0 x 2.0 | 0.7 / 0.4 | vertical-rib metal cladding (0.25 m ribs); no horizontal detail, stretch freely in V. Dark tint = slat screen, overhead doors |
| `louvres` | (0, 720, 1024, 64) | 0.3516-0.3828 | 2.0 x 1.5 | 0.6 / 0.5 | horizontal louvre blades (0.19 m pitch), frame line at u = 0; stack quads every 1.5 m |
| `roof_membrane` | (0, 784, 1024, 64) | 0.3828-0.4141 | 8.0 x 8.0 | 0.0 / 0.9 | white/grey roof membrane, seams every 2 m along U; stretch freely in V (planar roofs) |
| `dark_band` | (0, 848, 1024, 32) | 0.4141-0.4297 | 4.0 x 1.0 | 0.0 / 0.7 | dark grey band / soffit / slab edge |
| `red_banner` | (0, 880, 1024, 64) | 0.4297-0.4609 | 1.0 x 1.0 | 0.0 / 0.8 | red fabric banner, U 0..1 = banner width, V = banner height |
| `neutral` | (0, 944, 1024, 16) | 0.4609-0.4688 | 4.0 x 4.0 | 0.0 / 0.8 | near-white (236) with faint noise; stretch freely and tint to any colour by vertex colour |

### v2 tiles (campus)

Window tiles are one storey: emit one quad per storey band (`modelkit.storeys`), the storey
height may stretch the tile about 20 % either way. Wall-only tiles are stacked by
`modelkit.extrude` every `height_m`.

| Tile | px rect (x, y, w, h) | V range (glTF) | metres across x strip | metallic / roughness | Purpose |
|---|---|---|---|---|---|
| `brick_red` | (0, 1024, 1024, 48) | 0.5000-0.5234 | 6.0 x 3.0 | 0.0 / 0.9 | red-brown brick, running bond (0.2 m units, ~1 px courses); stack quads every 3 m or per storey |
| `brick_buff` | (0, 1072, 1024, 48) | 0.5234-0.5469 | 6.0 x 3.0 | 0.0 / 0.9 | buff/tan brick, same coursing as brick_red |
| `brick_punched_red` | (0, 1120, 1024, 64) | 0.5469-0.5781 | 4.8 x 3.8 | 0.0 / 0.85 (glass px 0.5 / 0.1) | red brick storey, 1.2 x 1.8 m punched windows on a 2.4 m bay (WWR 24 %), precast sill + lintel |
| `brick_punched_buff` | (0, 1184, 1024, 64) | 0.5781-0.6094 | 4.8 x 3.8 | 0.0 / 0.85 (glass px 0.5 / 0.1) | buff brick storey, same windows as brick_punched_red |
| `precast_punched_25` | (0, 1248, 1024, 64) | 0.6094-0.6406 | 6.0 x 3.8 | 0.0 / 0.8 (glass px 0.5 / 0.1) | light precast storey, 1.5 x 1.9 m windows on a 3 m bay (WWR 25 %); tint for grey/beige concrete |
| `precast_punched_40` | (0, 1312, 1024, 64) | 0.6406-0.6719 | 6.0 x 3.8 | 0.0 / 0.8 (glass px 0.5 / 0.1) | light precast storey, 2.0 x 2.28 m windows on a 3 m bay (WWR 40 %) |
| `precast_punched_60` | (0, 1376, 1024, 64) | 0.6719-0.7031 | 6.0 x 3.8 | 0.0 / 0.8 (glass px 0.5 / 0.1) | light precast storey, 2.4 x 2.85 m windows on a 3 m bay (WWR 60 %), centre mullion |
| `ribbon_window` | (0, 1440, 1024, 64) | 0.7031-0.7344 | 6.0 x 3.8 | 0.0 / 0.8 (glass px 0.5 / 0.1) | strip window z 1.0-2.5 m, mullions every 1.5 m, light precast spandrels above and below |
| `spandrel_band` | (0, 1504, 1024, 64) | 0.7344-0.7656 | 6.0 x 3.8 | 0.4 / 0.2 (glass px 0.5 / 0.1) | horizontal-band curtain wall: dark metal spandrel z 0-1.1 m, glass above, bright horizontal caps, faint 1.5 m mullions |
| `curtain_bronze` | (0, 1568, 1024, 64) | 0.7656-0.7969 | 7.0 x 4.0 | 0.55 / 0.08 | bronze-tinted curtain wall, 1.75 m bronze mullions, spandrel at the floor; one storey |
| `curtain_green` | (0, 1632, 1024, 64) | 0.7969-0.8281 | 7.0 x 4.0 | 0.55 / 0.08 | green-tinted curtain wall, same grid as curtain_bronze |
| `curtain_grey` | (0, 1696, 1024, 64) | 0.8281-0.8594 | 7.0 x 4.0 | 0.55 / 0.08 | dark grey tinted curtain wall, same grid as curtain_bronze |
| `storefront` | (0, 1760, 1024, 64) | 0.8594-0.8906 | 9.0 x 4.5 | 0.0 / 0.6 (glass px 0.5 / 0.1) | ground-floor storefront: 1.5 m bays, double door (u 3.0-4.8 m, 2.4 m tall), transom at 2.7 m, dark fascia 3.7-4.5 m |
| `garage_door` | (0, 1824, 1024, 32) | 0.8906-0.9062 | 4.0 x 4.0 | 0.5 / 0.45 | sectional overhead door with frame; map with fit (U 0..1 = door width, V = door height) |
| `concrete_board` | (0, 1856, 1024, 32) | 0.9062-0.9219 | 4.8 x 2.4 | 0.0 / 0.9 | board-formed concrete: 0.15 m boards, tie holes on a 0.6 m grid, form joint at u = 0; stack every 2.4 m |
| `stucco` | (0, 1888, 1024, 32) | 0.9219-0.9375 | 6.0 x 3.0 | 0.0 / 0.9 | light stucco / EIFS, control joint at u = 0; no horizontal detail, stretch freely in V |
| `metal_panel_h` | (0, 1920, 1024, 32) | 0.9375-0.9531 | 6.0 x 3.0 | 0.7 / 0.35 | horizontal metal panels 0.6 m tall, vertical joints every 3 m; stack every 3 m |
| `metal_seam` | (0, 1952, 1024, 32) | 0.9531-0.9688 | 4.5 x 3.0 | 0.7 / 0.4 | vertical standing-seam metal, seams every 0.45 m; no horizontal detail, stretch freely in V |
| `louvre_mech` | (0, 1984, 1024, 32) | 0.9688-0.9844 | 4.8 x 2.4 | 0.6 / 0.5 | mechanical louvre panel: blades ~0.15 m pitch, mullions every 1.2 m, frame; stretch up to ~2x or stack |
| `roof_gravel` | (0, 2016, 1024, 32) | 0.9844-1.0000 | 8.0 x 8.0 | 0.0 / 0.95 | ballasted gravel roof, no direction; planar roofs like roof_membrane |

### Swatches

| Swatch | px rect | UV centre (glTF) | sRGB | metallic / roughness |
|---|---|---|---|---|
| `white` | (0, 960, 128, 64) | (0.0625, 0.4844) | (236, 238, 238) | 0.0 / 0.4 |
| `metal_light` | (128, 960, 128, 64) | (0.1875, 0.4844) | (192, 196, 200) | 0.8 / 0.35 |
| `grey_mid` | (256, 960, 128, 64) | (0.3125, 0.4844) | (128, 132, 136) | 0.3 / 0.6 |
| `grey_dark` | (384, 960, 128, 64) | (0.4375, 0.4844) | (52, 56, 62) | 0.0 / 0.7 |
| `glass_black` | (512, 960, 128, 64) | (0.5625, 0.4844) | (26, 34, 44) | 0.6 / 0.1 |
| `cream` | (640, 960, 128, 64) | (0.6875, 0.4844) | (222, 212, 192) | 0.0 / 0.85 |
| `concrete` | (768, 960, 128, 64) | (0.8125, 0.4844) | (168, 164, 156) | 0.0 / 0.9 |
| `brick` | (896, 960, 128, 64) | (0.9375, 0.4844) | (150, 78, 60) | 0.0 / 0.9 |

Choosing a tile: red/brown brick = `brick_red` (walls) or `brick_punched_red` (storeys with
windows); tan = `*_buff`; concrete with windows = `precast_punched_25/40/60` by window share,
tinted (0.8-0.9) for grey concrete; long horizontal windows = `ribbon_window`; banded glass
boxes = `spandrel_band`; tinted glass = `curtain_bronze/green/grey`, blue = `glass_blue`,
clear = `curtain_clear`; any odd colour = `neutral` x vertex colour.

## Known limits

- The strips are thin (16-112 px), so they bleed into each other at far mip levels. The order
  keeps similar tiles next to each other.
- The mesh screen is opaque. It cannot show the glass behind it.
- Window tiles are 64 px per storey (about 17 px/m vertically vs 170 px/m across): fine at
  campus distance, soft up close. Windows have fixed widths and bays; real bays rarely match.
- Brick courses are about 1 px; up close brick reads as fine horizontal grain plus colour.
- Planar roofs stretch V over the whole roof, so roof noise turns into faint streaks along Y.
- Tints only darken: buff brick cannot be lightened, `neutral` (236) is the lightest base.

## Scans

On High, `viewer/src/campus/exteriors/scans.ts` lays photographed grain over these tiles and hangs rain stains from each wall's top edge.
`scans.py` downloads the pictures and packs them. All are CC0:

| Layer | Source | Author |
|---|---|---|
| smooth concrete | Poly Haven `concrete_wall_008` | Charlotte Baglioni, Dario Barresi |
| pebbled concrete | Poly Haven `gravel_concrete_02` | Charlotte Baglioni, Dario Barresi |
| gravel | Poly Haven `gravel_floor_02` | Dimitrios Savva, Jenelle van Heerden |
| stains | ambientCG `Leaking004`, `Leaking001`, `Leaking008` | ambientCG |
