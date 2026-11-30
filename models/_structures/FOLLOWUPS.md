# Follow-ups found while modelling structures

Problems in existing building models or viewer placement, found by the structure agents.
Not fixed on this branch: they belong to the building models.

| Where | Problem | Evidence | Fix idea |
|---|---|---|---|
| BI, MS, ES placement | BI-ST and ES-MS bridges sit at grade in the viewer; really they cross a service road ~4 m up | Esri aerial shows roads under both; 1 m terrain puts the road ~4 m below BI 01 / MS 01 | Viewer places these buildings on their low-side ground; place sloped-site buildings by entrance level, then rebuild BR_BI_ST, BR_ES_MS |
| HNSC or TFDL storeys | TFDL 02 bridge deck lands between HNSC F2 and F3 lines (~3 m off) | BR_HNSC_TFDL joint check | Recheck storey heights of both from plans/photos |
| CHC position | CHC model sits 3-4 m SE of the OSM Craigie Hall end; BR_CHC_MFH ends at the model's wall | OSM footprint vs CHC.glb | Re-register CHC, then rebuild BR_CHC_MFH |
| EEEL north wing | 4.5 m solid "north one-storey wing" (x -57.7..-8, y 15.4..21.1) is likely a roof slab at grade | KartaView frames 10213902, 24349069 (32 Ave, 2016-17) show only a grass berm up to ground-floor glass | Drop or lower the wing in EEEL/build.py |
| SB west entrance | Solid brick podium bump (x -52.4..-48.7, y -25.5..-15.2) is really an open entrance canopy ~3.6 x 10 m; covered footway way/1316801139 runs into it | OSM covered footway + building:part=roof way/1328267258 | Make that bump an open canopy in SB/build.py |
| MSC patio | ~16 m one-sided fence with gate (way/1323963874, node/12251409196) not modelled | OSM | Add a fence prop kind if fences are wanted |
| Benches at SH NE / KNA / SB seating areas | Concrete bench blocks and table rows not in OSM as benches | Esri aerial | Hand-place `bench_backless` / `picnic_table` props |
| CHE cmp render | `models/CHE/renders/cmp_ref1_qyd_aerial.jpg` still shows the CHE-AB bridge one floor low | bridge raised in this branch | Re-render CHE with its ref1 camera and rerun cmp.sh |
| Field 3/4 light poles | ~8 light poles clear on the aerial, not in OSM, not modelled | Esri aerial | Add to a new `SPT_FIELD_3_4` like Field 5's poles if aerial evidence is enough |
| SPT_ ground heights | Every SPT_ object reads its own ground from `data/terrain.json` | sportkit.py | Rebuild all SPT_ sites if terrain.json changes |
| Field 6 north sideline | White scorer hut with grey flat-roofed part (~18 x 4.5 m), shed (~6 x 10 m), two team benches: taken by neither the sports nor the section-6 agent | Esri aerial only; no City 3D entry | Model as part of SPT_FIELD_6 or a new STR_ folder once a photo confirms it |
| MS north vestibule | MS models it as a glass box; photo shows cream walls with a dark fascia canopy | Street View (view only) | Fix in MS/build.py |
| STR_HUT_ES | Not checked for clipping into the ES model (OSM leaves a 4.5 m gap) | | Ray test against ES.glb |
