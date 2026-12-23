# ART_L_STRADDLE reference pack: L-Straddle

Tags: [osm] from OpenStreetMap, [seen] in a photo or aerial, [inferred] deduced, not seen.

## Identification

Named in OSM. everydaytourist.ca: Marc Mellon, bronze, a young gymnast (a girl) whose body forms an "L", on the walk from the Olympic Arch to Kinesiology A. Google Street View (2014) shows the whole piece: she holds a straddle L-support on a bar, not a pommel horse.

## Position

Two Street View panos, viewed only (Google, all rights reserved, nothing stored in the repo):
- A at 51.0780699,-114.1326694, heading 349: the statue stands in front of the glass link (STR_LINK_KNB), about 9 m away (bar length and ground angle).
- B at 51.0778819,-114.1324077, heading 326: the statue next to the glass link, right of door 376 and beside the Kinesiology Complex sign.

The two rays cross at about 51.078151,-114.132694, 9.1 m along ray A. The OSM node lies 9.4 m from A at bearing 70, so it is not the object in view. centroid_latlon moved there, about 12 m WNW of the OSM node.

## OpenStreetMap (ODbL, (c) OpenStreetMap contributors)

node/2762720959: position.

## Photos and aerials (all view-only, in refs/view_only/, never committed)

| File | Source | Author | Licence | Used for |
|---|---|---|---|---|
| vo_lstraddle.jpg | https://everydaytourist.ca/calgary-visitor-information/2018/5/10/university-of-calgarys-public-art-gets-no-respect | everydaytourist.ca (2018) | All rights reserved (assumed), view only | material and colour (bronze); the figure is a girl |
| vo_esri_lstraddle.jpg | https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/export (50 m square centred on the OSM point, EPSG:3857, 768 px, 0.065 m/px) | Esri, Maxar and contributors | Esri terms, view only | setting only: the statue is hidden under trees |
| vo_bing_lstraddle.jpg | https://ecn.t*.tiles.virtualearth.net/tiles/a{quadkey}.jpeg (z20 tiles, 36 m crop centred on the OSM point) | Microsoft Bing Maps | Bing terms, view only | setting only: the statue is hidden under trees |

Searched: Wikimedia Commons geosearch (120 m; only building photos nearby), web search (UCalgary news and art pages, everydaytourist.ca, Avenue Calgary, Waymarking, Herringer Kiss Gallery, the Gauntlet). No Mapillary (needs a key). No free-licence photo of this piece was found, so refs/ holds none.

## Model (reworked 2026-12-23)

| Item | Value | Source |
|---|---|---|
| Pose | straddle L-support: hands together on the bar, straight arms, shoulders over them, hips 0.2 m behind and clear of the bar, legs level and about 140 degrees apart, toes pointed, head up and turned a little to her left | [seen] both photos, SV pano A |
| Hair | combed back in strands, two short bunches | [seen] |
| Clothes | none can be made out in the bronze; the body is left smooth | [seen], simplified |
| Bronze | worn grey-brown, soft sheen: `white` x (0.62, 0.53, 0.45), hair a shade darker; the beam browner; the post dark | [seen] |
| Beam | 1.5 x 0.12 x 0.15 m, chamfered edges, top 1.2 m above the grass | [seen] SV scale |
| Post | one square post 0.13 m under the beam, off centre, base plate on a low concrete pad | post [seen]; pad [inferred] |
| Height | about 2.05 m to the crown | [seen] SV scale |
| Orientation | beam across view A (11 deg CCW from east), she faces WSW | [seen] SV |

Photos used, all view only, saved outside the repo in `local/objects/refs/art-b/`:
- https://www.calgarypublicartguide.com/works/l-straddle (seen 2026-12-23): whole figure from her front right
- https://everydaytourist.ca/calgary-visitor-information/2018/5/10/university-of-calgarys-public-art-gets-no-respect (2018 photos, seen 2026-12-23): body and head close up

Budget: one mesh, the shared trim material; sizes and triangles in meta.json.
