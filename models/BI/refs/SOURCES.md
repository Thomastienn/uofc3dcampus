# BI reference sources

| File | URL | Author | Licence | Notes |
|---|---|---|---|---|
| ref1_qyd_aerial.jpg | https://commons.wikimedia.org/wiki/File:UofC-Aerial.JPG | Qyd | CC BY 2.5 | Crop 300 x 200 px at original scale (2235 x 1614), offset 1500,400. Oblique aerial from the SSW, winter; shows the SW and SE faces and the roof |

View only (`view_only/`, gitignored, never committed):

| File | URL | Author | Licence | Notes |
|---|---|---|---|---|
| vo_esri_aerial.jpg | https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer (export, bbox -114.1270,51.0789,-114.1243,51.0809) | Esri, Maxar and contributors | All rights reserved | Vertical satellite view; roof layout, penthouse position |
| vo_esri_sq.jpg | (same, resized to 768 x 902 so metres are square) | | | For the vo_esri side-by-side |
| vo_ucal_dji0911_full.jpg | https://www.ucalgary.ca/live-uc-ucalgary-site/sites/default/files/2020-03/DJI_0911-Pano-No%20Crane.jpg | University of Calgary | All rights reserved | Drone panorama (hero image of https://www.ucalgary.ca/facilities/buildings-grounds/buildings/biological-sciences), summer; NE face frontal, NW face receding, roof, penthouse, 3 corner towers |
| vo_ucal_dji0911.jpg | https://www.ucalgary.ca/live-uc-ucalgary-site/sites/default/files/styles/ucws_hero_cta_desktop/public/2020-03/DJI_0911-Pano-No%20Crane.jpg | University of Calgary | All rights reserved | Same, 1500 px web size |
| vo_dji0911_crop.jpg | (crop 1000 x 600 at +1000+254 of vo_ucal_dji0911_full.jpg) | | | Image for the vo_dji0911 camera |
| vo_ucal_dji0961_full.jpg | https://science.ucalgary.ca/sites/default/files/2019-10/DJI_0961-Pano.jpg | University of Calgary | All rights reserved | Drone panorama (on https://science.ucalgary.ca/biological-sciences/about); NE and SE faces from the E, roof close-up: paired piers, chamfered towers with dome skylights, roof pavers, olive metal penthouse |
| vo_ucal_dji0961.jpg | https://science.ucalgary.ca/sites/default/files/styles/ucws_image_with_text_desktop/public/2019-10/DJI_0961-Pano.jpg | University of Calgary | All rights reserved | Same, 570 px web size |

Searched without a usable BI photo: Commons categories "University of Calgary" and "Buildings of the
University of Calgary" (Daderot CC0 set DSC00129-00189 covers EEEL, ICT, ES, Science B, not BI),
Commons search; KartaView API (https://api.kartaview.org/2.0/photo/?lat=51.0799&lng=-114.1257&radius=250:
2016-17 car sequences on Crowchild Trail and campus roads, BI hidden by trees or out of frame);
UCalgary Built History site (https://asc.ucalgary.ca/buildings/, now 404, not archived); UCalgary
Archives file FL0013 "Biological Sciences building 1970-1973" (catalogue only, no images online).

Heights (not a photo): City of Calgary Open Data, "3D Buildings - Citywide"
(https://data.calgary.ca/resource/cchr-krqg.json, query `within_circle(polygon, 51.0799086, -114.1256809, 70)`),
struct_id 1382340, Open Government Licence - City of Calgary. Ground 1106.46 (S corner) to 1111.49
(N corner), rooftop 1137.80 (on the penthouse).

Footprint: OpenStreetMap way/4973054 "Biological Sciences", (c) OpenStreetMap contributors, ODbL.
Floor plans (`data/BI.json`): (c) University of Calgary; only derived outline plots are committed (`refpack/plans/`).
