# STR_KNA_BIKES reference pack: bike parking at the Kinesiology entrance

Tags: [osm] from OpenStreetMap, [seen] in a photo or aerial, [inferred] deduced, not seen. Sources:
`../refs/SOURCES.md`. Credits: University of Calgary (photo), UC Geospatial (Street View pano), Google
satellite imagery, OpenStreetMap contributors.

Re-checked 2026-12-03 against IMG_0252, the July 2026 UC Geospatial pano and Google 2026 satellite: a top
render at the satellite scale puts the four model pads on the four real strips, and a render from the photo
side shows the same pad order, stand type and station place. Kept as is.

This model replaces the two generic street props at those OSM nodes (viewer/src/map/ground/osmGround.ts `MODELLED`).

| Item | Value | Source |
|---|---|---|
| Pads | four pale concrete strips set in darker pavers, 0.95 m wide, 3.7 to 7.1 m long, bearing 61.5 deg | [seen] photo; [sat] Google 2026, overlay checked |
| Stands | 30 grey square-tube inverted U with chamfered shoulders, 0.76 m wide, 0.92 m tall | shape, size [seen] photo fit; 30 = capacity 60 [osm] |
| Stands per pad (north to south) | 8, 5, 8, 9, about 0.77 m apart | [seen] aerial; counts good to about one stand per pad |
| Repair station | dark pylon about 1.5 m labelled BICYCLE REPAIR STATION, one top hanger arm, pump on the side, at the plaza end of the north pad | [seen] photo and 2026 pano; the back [inferred] |
| Not modelled | parked bicycles, bins, lettering on the station | bikes are not permanent |
