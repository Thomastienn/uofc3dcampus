# PF reference sources

## Committable photos (refs/)

| File | URL | Author | Licence |
|---|---|---|---|
| ref1_aerial.jpg | https://commons.wikimedia.org/wiki/File:UofC-Aerial.JPG (400 x 260 crop at +1380+700 of the 2235 x 1614 original, not rescaled) | Qyd (Wikimedia Commons) | CC BY 2.5 |

No freely licensed ground-level exterior photo of PF was found. Searched (first pass):
Wikimedia Commons (full-text, bitmap, categories), Openverse, Flickr site search, UCalgary
facilities / news / Nursing / SAPL pages, DIALOG, Skyrise Cities, web search. Second pass:
Commons geosearch (400 m around PF: only portraits, interiors and other buildings), Commons
search for nearby buildings, KartaView API (coverage only at the drop-off loop S of PF),
UCalgary news pages on the MacKimmie/PF redevelopment, Ancillary classroom page, Gauntlet
articles, several web searches (architect, faculties, flickr).

## View-only (refs/view_only/, gitignored, never commit)

| File | URL | Author | Licence | Use |
|---|---|---|---|---|
| view_only/vo_ucalgary_hero.jpg | https://www.ucalgary.ca/facilities/buildings-grounds/buildings/professional-faculties (hero image, file name "Professional Faculties Building (Dave Brown flickr).jpg") | Dave Brown (via UCalgary) | unknown / all rights reserved | SW end + SE long face, storey count, materials |
| view_only/vo_esri_aerial.jpg | https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer (export, 150 x 150 m around the centroid) | Esri, Maxar and contributors | Esri terms, view only | roof layout, skylights, setbacks |
| view_only/wm_UofC-Aerial.jpg | https://commons.wikimedia.org/wiki/File:UofC-Aerial.JPG (original) | Qyd | CC BY 2.5 | source of ref1 (kept whole here only to re-crop) |
| view_only/vo_ancillary.jpg | https://www.ucalgary.ca/ancillary/accommodations-and-events/conference-and-events/classrooms/professional-faculties-building (hero, 2020-01/1_0.jpg) | UCalgary | all rights reserved | SW end frontal, windows per row, base |
| view_only/vo_kv_205625743.jpg | https://api.kartaview.org/2.0/photo/?lat=51.0774&lng=-114.127 (photo id 205625743) | KartaView contributor | CC BY-SA 4.0 per KartaView terms, kept view only | shows Murray Fraser Hall, not PF; not used |
| view_only/vo_sv_sw.jpg | Google Street View pano 51.0767989,-114.1277571 (2014), heading 35 | Google | Google terms, view only | SW end colours, windows, entrance |
| view_only/vo_sv_se.jpg | Google Street View (2026, UC Geospatial) | UC Geospatial / Google | Google terms, view only | SE precast base and glazing |
| view_only/vo_pf30_header.jpg | https://nursing.ucalgary.ca/PFturns30 (hero) | UCalgary | all rights reserved | graphic, not used |
| view_only/vo_florence_hero.jpg, vo_florence_img.webp | https://nursing.ucalgary.ca/alumni/finding-florence | UCalgary | all rights reserved | graphic / interior, not used |
| view_only/vo_evds.jpg | https://www.ucalgary.ca/facilities/buildings-grounds/buildings/professional-faculties (second image) | UCalgary | all rights reserved | interior workshop, not used |

## Footprint

OSM way/4976658 "Professional Faculties", (c) OpenStreetMap contributors, ODbL.

## Plans

`data/PF.json` UCalgary wayfinding floor plans (c) University of Calgary. Only the derived
outline plots in `refpack/plans/` are committed.
