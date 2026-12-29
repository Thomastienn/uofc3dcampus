# What the insides look like

Research note for campusfinder. Question: which materials and colours do the halls of each building have, so that Explore 3D can tell one
building from the next? All sources were viewed on 2026-12-23, and those from `ucalgary.ca/live-uc-ucalgary-site` and Google Maps place photos for KNA on 2026-12-28. The pictures are references only: none is in the repository.

The result is `viewer/src/explore/indoor/surfaces/materials.ts`. A photo gives the kind of a material and about its colour, for the spot it was
taken at. That every hall of the building has it, on every floor, is a guess. So are the sizes of tiles and bricks, the pipes, and the tone of
the light.

## Seen in a photo of a hall or lobby

| Building | What it shows | Source |
| --- | --- | --- |
| AB | grey-blue painted block with the Department of Art sign, pale speckled floor, tile ceiling | <https://ucalgary.ca/live-uc-ucalgary-site/sites/default/files/styles/ucws_image_desktop/public/2020-03/Art%20Building%20Interior.png> |
| AD | red brick over a green base, pale tiles, in the atrium | <https://ucalgary.ca/news/making-space-improved-student-experience> |
| EDT | white wall with a dark grey band and EDT lettering, blue-grey floor with pale bands | <https://ucalgary.ca/live-uc-ucalgary-site/sites/default/files/styles/ucws_image_desktop/public/2020-03/Education_011A0495_F.jpg> |
| EEEL | pale floor, wood slat ceiling, a lime green wall, bare concrete | ArchDaily, project 356805 |
| ENG | yellow gallery walls, round concrete columns, polished stony floor, white ceiling | Diamond Schmitt, project photos |
| ES | orange-red brick outside the Gallagher Library, wood soffit | <https://ucalgary.ca/news/photo-installations-across-campus-provide-windows-universitys-past> |
| HNSC | bare concrete, polished pale floor, atrium | <https://ucalgary.ca/live-uc-ucalgary-site/sites/default/files/styles/ucws_image_desktop/public/2023-04/220914_Hunter-Student-Commons-022_0.jpg> |
| ICT | grey painted block, bare dark ceiling with ducts, grey-brown floor, large windows | <https://archinect.com/dehronek_leedap/project/university-of-calgary-information-communication-technology-building>, "exposed concrete finish": <https://canadianconsultingengineer.com/features/award-of-merit-ict-building> |
| KNA | cafe seating: white tile ceiling, speckled grey floor, one red wall (Google Maps place photo of Good Earth KNA) | <https://lh3.googleusercontent.com/grass-cs/AABkmLc88fT-XK_aRMAjinOlDJ3LP48RmIy4ACEJ6aTU1hfZm99PMDLn84IIcFxARI3lEZfH9pHyP_duXV7qoVSPTSfObohFQLleLJzcDI8QpGV9yUglcOprfZ8UU-dxjExVRqosCgCH99GGr_s> |
| KNB | "Atrium in KNB": white walls, red round columns, dark floor | <https://ucalgary.ca/live-uc-ucalgary-site/sites/default/files/styles/ucws_image_desktop/public/2020-04/KinesAtrium_011A0479_F.jpg> |
| MH | dark ceiling with deep beams, olive columns, beige floor | the same UCalgary news page as ES, "A display at Mac Hall" |
| MS | on the Math Sciences page: brick wall with lockers, quarry tiles, wood ceiling with dark beams | <https://ucalgary.ca/live-uc-ucalgary-site/sites/default/files/styles/ucws_image_desktop/public/2020-04/math_sciences980.png> |
| MSC | cream glazed tiles with a light grid, grey split-face block, a cream band with a maroon stripe, white tile ceiling | Wikimedia Commons, `Students_Union_University_of_Calgary_Offices.jpg` and the photo of the Goddess of Democracy; Google Maps photos |
| MT | bare concrete ceiling with white baffles, large pale tiles, white walls | DIALOG, MacKimmie Complex |
| MTH | pale terrazzo, pale wood, teal | <https://livewirecalgary.com/2023/11/08/ucalgary-launches-first-of-its-kind-autonomous-food-retailer/>, UCalgary News |
| RC | entrance stair: slate crazy paving, pale walls, wood window frames (on the Craigie Hall page, file name says Rozsa Centre) | <https://ucalgary.ca/live-uc-ucalgary-site/sites/default/files/styles/ucws_image_desktop/public/2020-04/RozsaCentre_011A5830_F.jpg> |
| SA | on the Science A page: white walls and columns, white speckled floor, tile ceiling | <https://ucalgary.ca/live-uc-ucalgary-site/sites/default/files/styles/ucws_image_desktop/public/2020-05/ScienceA_011A0661_F_1.jpg> |
| SH | atrium: wood panels, white bands, red-brown quarry tiles, glass roof | <https://ucalgary.ca/live-uc-ucalgary-site/sites/default/files/styles/ucws_image_desktop/public/2020-06/Scurfield_011A0561final_0.jpg> |
| SS | red-brown quarry tiles, white walls and columns, white ceiling with round white ducts, dark bronze windows | Wikimedia Commons, `Social_Science_Hallway_of_the_University_of_Calgary.jpg` |
| ST | wood slat ceiling, pale grey floor, walls of grey pebble-dash, arches | Wikimedia Commons, `U_of_C_(28176306742).jpg` (under_volcano, CC BY-SA 2.0, 2016-07-06) |
| TFDL | pale perforated metal ceiling with lines of light, pale grey floor, white columns | Kasian, project photos |
| TI | wood boards, red-brown wood slats, polished concrete | Diamond Schmitt, project photos of the Taylor Institute |

The ST photo does not name the building. The sculpture in it looks like the Zipper, which UCalgary's art page places in the lobby of Science
Theatres (`campus-gaps.md`), so it is probably ST. `Science_Theatres_of_the_University_of_Calgary.jpg` (Wikimedia Commons) shows dark red-brown
brick and arches in another part of ST, which is not drawn.

## Only from classrooms

UCalgary's Classroom Search Tool has photos of the rooms, not of the halls (retrieved 2026-12-05). The colours of the rooms are carried over to
the halls, which is a guess.

| Building | Rooms | What they show |
| --- | --- | --- |
| EDC | several | white painted block, olive vinyl, tile ceiling |
| ENA | 101 | green and cream walls |
| ENC | 70 | ground concrete with its stones showing |
| ENE | 241 | wood panels |
| SB | several, 144, 146 | grey-mauve walls, dark teal rail, dark grey floor, tile ceiling |

ENB has no photo either way: its painted block and plain floor only keep it apart from ENA and ENC.

## Not found

No photo of a hall or lobby was found for:

| Building | What was tried, and what turned up |
| --- | --- |
| EDC | facilities Education page and a search: nothing of its halls (the page shows EDT) |
| SB | facilities page and a search: a lecture theatre only |
| ST | facilities page: lecture theatres only (the entry rests on the photo above) |
| MFH | facilities page and a search: a lecture room only |
| PF | facilities page (a workshop), DIALOG's MacKimmie page (no PF inside), a search |
| MEB, CCIT | facilities pages: laboratories only |
| BI | facilities page and searches: nothing inside |
| ENA, ENB, ENC, ENE, ENF | searches, engineering news pages, ArchDaily: only the new atrium (ENG) |
| CHA to CHG | facilities and news pages, Wikimedia Commons, searches: classrooms and a lecture theatre only |
| GR | not searched |

Not sure which building: Wikimedia Commons `UCalgary_Tunnel.jpg` (a service tunnel).

The other buildings were not looked for. Those with no photo and no classroom have the finishes of their family (brick, wood, concrete, glass
or lab), which follows the year and the outside. `digitalcollections.ucalgary.ca` and Behance refuse automated reads.
