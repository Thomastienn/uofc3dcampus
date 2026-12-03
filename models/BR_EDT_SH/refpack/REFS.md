# BR_EDT_SH: Education Tower - Scurfield Hall skybridge, reference pack

Visual model only; no navigation or routing data was changed. Footprint: OSM way/106778987
(`refpack/osm.json`), tags `bridge=yes`, `building:min_level=1`, `min_height=3.66`.

This link used to be part of `models/SH`. It was removed there, because SH stands on a lower
terrain base (-3.9) than EDT (-1.6): the viewer drew the link from y 0.0 to 4.4, cutting
through EDT's 1-storey annex under it (top y 2.2) and about 1.8 m below the LiDAR roof.

## Heights (viewer y; model z = y + 1.76)

| Level | y | Source |
|---|---|---|
| Roof | 6.25 | [DSM] NRCan HRDEM 1 m surface, flat bridge roof 5.9-6.5 over all three legs (LiDAR 2020) |
| Deck | 2.65 | EDT level 02 (z 4.25 on base -1.6) [inferred in EDT] |
| Soffit | 2.2 | top of EDT's annex under the bridge; OSM `min_height=3.66` above the ground there gives about 1.9 |

Ground under the bridge in the viewer runs from y -1.6 (EDT end) to -3.9 (SH end, a levelled
terrain pad); the 1 m DTM shows about -2.4 at the SH end.

## Ends

- **EDT**: the tower wall in the model lies 0.35 m inside the OSM end, so the walls run into it.
  Deck = EDT level 02.
- **SH**: walls run 0.25 m past the OSM end into SH's south-west wall (checked by ray casts).
  **Unsure:** the deck meets the SH model mid-storey (SH level 02 is at y 0.6, 03 at 4.4).
  The DSM puts SH's real roof at about y 16.2 against 12.4 in the SH model, so the SH model
  probably stands about 2 to 4 m low on its base; that was not changed here.

## What each part rests on

| Part | Status |
|---|---|
| Z-shaped plan, flat grey roof with three small hatches, ends at both walls | [seen] OSM, Esri aerial (view only); hatch positions approximate |
| Glazed all round in dark bronze/black frames, flat dark roof edge, pale concrete floor slab | [seen] outdoor zone survey, ground-level imagery dated Jun 2026 (view only, nothing stored) |
| Slim concrete columns under the free spans | [seen] same survey; **positions and count [inferred]** (bends, mid-leg, clear of EDT's annex) |

`ref1_aerial_qyd` uses SH's fitted camera moved into this frame; in the winter photo the bridge
itself is mostly in shadow and behind trees.
