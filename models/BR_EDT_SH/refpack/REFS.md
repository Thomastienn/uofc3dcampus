# BR_EDT_SH: Education Tower - Scurfield Hall skybridge, reference pack

Visual model only; no navigation or routing data was changed. Footprint: OSM way/106778987
(`refpack/osm.json`), tags `bridge=yes`, `building:min_level=1`, `min_height=3.66`.

This link used to be part of `models/SH`. It was removed there, because SH stands on a lower
terrain base (-3.9) than EDT (-1.6): the viewer drew the link from y 0.0 to 4.4, cutting
through EDT's 1-storey annex under it (top y 2.2) and about 1.8 m below the LiDAR roof.

## Heights (deck-relative; deck = EDT F02 as the viewer draws it, layout.json)

| Level | z - deck | Source |
|---|---|---|
| Roof | +3.65 | [DSM] NRCan HRDEM 1 m surface, flat bridge roof viewer y 5.9-6.5 over all three legs (LiDAR 2020) |
| Glazing head | +3.0 | [seen SV May 2023] band 18 : glazing 47 : fascia 12 px, glazing ~2.5 m |
| Band top | +0.5 | same |
| Soffit | -0.45 | = top of EDT's annex under the bridge (EDT z 3.8); OSM `min_height=3.66` |

## Ends

- **EDT**: the tower wall in the model lies 0.35 m inside the OSM end, so the walls run into it.
- **SH**: walls run 0.25 m past the OSM end into SH's south-west wall (checked by ray casts).
  **Unsure:** SH F02 is 0.9 m lower than EDT F02 in the viewer, so the flat deck meets the SH
  wall above SH F02. The DSM puts SH's real roof at about y 16.2 against 12.4 in the SH model,
  so the SH model probably stands low on its base; that was not changed here.

## What each part rests on

| Part | Status |
|---|---|
| Z-shaped plan, flat grey roof with three small hatches, ends at both walls | [seen] OSM, Esri aerial (view only); hatch positions approximate |
| Black-framed glazing (~2 m bays), black fascia, light concrete deck band | [seen] Google Street View May 2023, 51.07701,-114.12568 heading 330 (view only) |
| Thick square concrete pillars (0.8 m): S face of the W leg near EDT, a pair across the W leg, inner bend, SW and NW corners of the SH leg | [seen] same SV; positions from rays off the pano, about +-1 m |

`ref1_aerial_qyd` uses SH's fitted camera moved into this frame; in the winter photo the bridge
itself is mostly in shadow and behind trees.
