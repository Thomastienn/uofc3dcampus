# Shared facade trim sheet

Campus-wide texture set for mobile building models: one material, one draw call per
building. Generated procedurally by `make_trim.py` (numpy + PIL). It contains no photo pixels.

    python3 models/_shared/make_trim.py

| File | Size | Content |
|---|---|---|
| `facade_trim.webp` | 1024 x 1024, lossy q90 | base colour (sRGB) |
| `facade_trim_mr.webp` | 256 x 256, lossless | glTF metallic-roughness (G = roughness, B = metallic), one value per tile |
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

| Tile | px rect (x, y, w, h) | V range (glTF) | metres across x strip | metallic / roughness | Purpose |
|---|---|---|---|---|---|
| `glass_blue` | (0, 0, 1024, 112) | 0.0000-0.1094 | 7.0 x 4.3 | 0.55 / 0.08 | blue vision glass, 1.75 m mullions, dark spandrel at the floor, transom; one storey |
| `glass_pale` | (0, 112, 1024, 112) | 0.1094-0.2188 | 7.0 x 4.3 | 0.55 / 0.1 | pale/grey vision glass, same grid as glass_blue; one storey |
| `panel_white` | (0, 224, 1024, 112) | 0.2188-0.3281 | 7.0 x 4.3 | 0.05 / 0.35 | white opaque panel (back-painted glass / composite), 1.75 m joints, 3 panels per storey |
| `curtain_clear` | (0, 336, 1024, 112) | 0.3281-0.4375 | 6.0 x 6.5 | 0.6 / 0.06 | clear curtain wall, 1.5 m mullion caps, transom at mid storey, dark slab band at top; one tall storey |
| `cream_precast` | (0, 448, 1024, 96) | 0.4375-0.5312 | 6.0 x 3.0 | 0.0 / 0.85 | smooth cream precast, 3 x 1.5 m joints; stack quads every 3 m. Tint by vertex colour for grey precast |
| `mesh_screen` | (0, 544, 1024, 112) | 0.5312-0.6406 | 6.0 x 8.5 | 0.8 / 0.45 | woven stainless mesh screen, 6 m bays with a dark joint at u = 0; stretch over the screen height |
| `ribbed_metal` | (0, 656, 1024, 64) | 0.6406-0.7031 | 2.0 x 2.0 | 0.7 / 0.4 | vertical-rib metal cladding (0.25 m ribs); no horizontal detail, stretch freely in V. Dark tint = slat screen, overhead doors |
| `louvres` | (0, 720, 1024, 64) | 0.7031-0.7656 | 2.0 x 1.5 | 0.6 / 0.5 | horizontal louvre blades (0.19 m pitch), frame line at u = 0; stack quads every 1.5 m |
| `roof_membrane` | (0, 784, 1024, 64) | 0.7656-0.8281 | 8.0 x 8.0 | 0.0 / 0.9 | white/grey roof membrane, seams every 2 m along U; stretch freely in V (planar roofs) |
| `dark_band` | (0, 848, 1024, 32) | 0.8281-0.8594 | 4.0 x 1.0 | 0.0 / 0.7 | dark grey band / soffit / slab edge |
| `red_banner` | (0, 880, 1024, 64) | 0.8594-0.9219 | 1.0 x 1.0 | 0.0 / 0.8 | red fabric banner, U 0..1 = banner width, V = banner height |

Rows 944-959 are free (16 px).

| Swatch | px rect | UV centre (glTF) | sRGB | metallic / roughness |
|---|---|---|---|---|
| `white` | (0, 960, 128, 64) | (0.0625, 0.9688) | (236, 238, 238) | 0.0 / 0.4 |
| `metal_light` | (128, 960, 128, 64) | (0.1875, 0.9688) | (192, 196, 200) | 0.8 / 0.35 |
| `grey_mid` | (256, 960, 128, 64) | (0.3125, 0.9688) | (128, 132, 136) | 0.3 / 0.6 |
| `grey_dark` | (384, 960, 128, 64) | (0.4375, 0.9688) | (52, 56, 62) | 0.0 / 0.7 |
| `glass_black` | (512, 960, 128, 64) | (0.5625, 0.9688) | (26, 34, 44) | 0.6 / 0.1 |
| `cream` | (640, 960, 128, 64) | (0.6875, 0.9688) | (222, 212, 192) | 0.0 / 0.85 |
| `concrete` | (768, 960, 128, 64) | (0.8125, 0.9688) | (168, 164, 156) | 0.0 / 0.9 |
| `brick` | (896, 960, 128, 64) | (0.9375, 0.9688) | (150, 78, 60) | 0.0 / 0.9 |

## Known limits

- The strips are thin (32-112 px), so they bleed into each other at far mip levels. The order
  keeps similar tiles next to each other.
- The mesh screen is opaque. It cannot show the glass behind it.
- Still missing for other campus buildings: brick coursing, board-formed and precast concrete
  with punched windows, ribbon windows, and spandrel glass in other tints (bronze, green).
  Generic storefront doors are missing too. Add them as new strips in the free rows, or grow
  the sheet to 1024 x 2048 if that is needed.
