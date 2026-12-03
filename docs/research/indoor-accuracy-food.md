# Indoor accuracy: food, shops, lounges, ATMs, service desks

Audit read 2026-12-02. Rule: place only what certainly exists at an outlet (positions approximate); anything guessed is
left out, and a counter or a name sign alone is acceptable. Photos were viewed for reference only and are not stored.

| Place | Shown | Evidence | Source |
|-------|-------|----------|--------|
| All main-campus outlets (existence) | name, counter | official outlet list, which says it may be out of date | <https://ucalgary.ca/ancillary/food-services> |
| Last Defence Lounge | bar, tables, dark counter | photos of tables and black/wood room; licensed pub serving draught craft beer. No booths or vending seen | <https://www.lastdefencelounge.ca/>, <https://www.lastdefencelounge.ca/about> |
| The Den, Black Lounge | bar, tables | "two floors of restaurant and bar space". No interior photo found | <https://www.su.ucalgary.ca/?p=20400>, <https://den.su.ucalgary.ca/the-tradition-multi/> |
| Quick Eats | teal wall, coffee station, two drink fridges, snack shelves, no till | photo; staffless store | <https://livewirecalgary.com/2023/11/08/ucalgary-launches-first-of-its-kind-autonomous-food-retailer/> |
| The Market | wood counter, coffee, smoothie blenders, pastry case | photo and menu text | <https://arts.ucalgary.ca/news/haskayne-school-business-collaborates-dop-and-phil-sebastian-bring-new-dining-experience-students> |
| The Exchange | wood counter, blue tile wall | photo; serves D.O.P pasta | same |
| The Hot Seat | griddle and fryer line | made-to-order breakfast, burgers, fries | same |
| Stör | shelves, drink fridges, counter | sells pop, snacks, ice cream, sandwiches | <https://su.ucalgary.ca/programs-services/student-services/stor/> |
| Bound & Copied | used-book shelves, self-serve copiers, tan counter, blue walls | page text and its (old) photo | <https://su.ucalgary.ca/programs-services/student-services/bound-copied/> |
| Dopamine Dreams | counter, name (black and white) | "Located In Mac Hall"; layout and display furniture not confirmed | <http://www.dopaminedrea.ms/> |
| Tri Hub, Varsity Drugstore | racks / pharmacy shelving, counter | tenant list; no photos | <https://su.ucalgary.ca/about/who-we-are/macewan-student-centre/tenants/>, <https://ucalgary.ca/student-services/welcome-centre/resources> |
| ATMs | one machine per listed point | tenant list names BMO (two spots), Scotiabank, CIBC, RBC, TD off the food court; the row there follows OSM points; connectFirst is OSM only | tenant list above, <https://maps.rbcroyalbank.com/AB-CALGARY-branch-784>, OpenStreetMap |
| Law, Doucette, Gallagher libraries | bookshelves, desk | pages describe on-site collections | <https://library.ucalgary.ca/branches/bennett-jones-law-library>, <https://library.ucalgary.ca/branches/doucette-library>, <https://library.ucalgary.ca/branches/gallagher-library> |
| Taylor Family Digital Library floor 1, Business and Health Sciences libraries | desk only | TFDL books are mostly on upper floors; no current shelving evidence for the other two | <https://www.constructioncanada.net/hitting-the-books-at-the-taylor-family-digital-library/>, <https://library.ucalgary.ca/business> |
| Good Earth TFDL | red-orange back wall, light wood counter | Google Maps photo (Jan 2022); the photo shows it open to the atrium by the big stair, but the floor plan and OSM disagree on the spot, so it stays at the campus map point | Google Maps |
| Good Earth ICT | curved dark wood counter, red-orange back wall | Google Maps photo (Oct 2026); the cream curved fascia is not modelled, because signs only draw white text on the brand colour | Google Maps |
| Cinnzeo | yellow-orange fascia and back wall, wood counter, glass pastry case, coffee machine; no oven seen | Google Maps photo (Dec 2021) | Google Maps |
| The Landing | buffet stations: taupe counters, pans under sneeze guards; no name fascia | Google Maps photos; only two stations are placed, at the campus map point, since the hall's layout is unknown | Google Maps |
| Konz Pizza (ICT) | removed | Google Maps says permanently closed; OSM marks the ICT units vacant since 2024-10-24; the food services list is out of date | Google Maps, OpenStreetMap |
| Good Earth, Jugo Juice colours | sign and panels | chain logo / site icon | <https://goodearthcoffeehouse.com/>, <https://jugojuice.com/> |

## Seating and planting seen in photos

Furnished from photos instead of the generic table grid (`viewer/src/interior/photoRooms.ts`, models from
`models/_interior/build_seating.py`). Positions are approximate (EEEL 112 about 3 m) and counts are chosen to fit.

| Room | Shown | Evidence | Left out |
|------|-------|----------|----------|
| MacHall food court: MSC 249, MSC 294C, MH 215 | long parallel rows of grey-beige tables with a dark edge and fixed backless black stools | 2015 and 2016 photos and a virtual-tour thumbnail; no photo is tied to one room, so row direction (the room's long axis) and counts are assumed | planters with trees, red-brown round columns, waste stations: positions unknown |
| EEEL 112 | low white tables with white shell chairs (red-brown pads) to the west, high tables with orange bar stools to the north-east, one stainless bar-height counter unit to the south | one public photo; the room match is inferred from the plan | square concrete columns: not in the floor plan, positions along the wall unknown |
| AD 109 (Administration atrium) | low planting beds along both long walls, with one palm and three indoor trees (which beds hold them is assumed) | photos of the atrium | seats, lamp posts, deck, statues: positions unknown |

## MacEwan audit 2026-12 (360 photos: MSC food court Jul 2018, MH food court and Tim Hortons Nov 2022)

Carl's Jr. black fascia; Dairy Queen / Orange Julius blue; Bake Chef Co. two bakery cases; Korean BBQ steam-table buffet
(no griddle); Last Defence Lounge about ten bar stools along the bar; RBC On Campus (MSC 197) an advice space with high
tables and its ATM inside. Chaiiwala of London closed; Tim Hortons Express was the same MH counter as Tim Hortons.
Not yet shown: microwave row on the MH floor 2 food court (spot unknown), Starbucks glass walls and stools, Dopamine
Dreams folding glass grille, Umi / Freshco Poke / Jugo Juice / Mr. Pretzels colours, timber beams in the lounge.

## Choices without a source

- Equipment kept on business type alone: coffee machines at cafes, pastry cases at Starbucks and Good Earth, urns and
  baked goods at Tim Hortons, soda fountains at A&W, Carl's Jr. and Subway, an ingredient line at Subway, soft serve and
  blenders at Dairy Queen / Orange Julius, pizza ovens, gyro spits at OPA!, a sushi display at Umi, steamers at La Fe Dim
  Sum, griddles at A&W, Carl's Jr., Just Chicken and Noodle & Grill, ovens and baked goods at Mr. Pretzels, blenders at Jugo Juice and Brew & Blendz, tables in The Landing, clothing racks in the UCalgary Bookstore,
  bookshelves in the Medical Bookstore, a desk at each service office (study, lounge and seating places and the Q Centre get only their map label: no name board was seen).
- Counter and name only (equipment unconfirmed): Bake Chef Co., Freshco Poke, Kobe Beef, True Eats.
- Chain brand colours for Carl's Jr., A&W, Tim Hortons, Starbucks, Subway, Dairy Queen, Domino's, the banks and the
  UCalgary bookstores were not re-checked against campus photos. Other unverified colours are neutral grey.
- Removed everywhere: booths, bar stools (except Last Defence Lounge), vending machines in lounges, bookshop display tables, fruit crates, shake
  machine, tables around cafe and food counters, repeated copies of the same machine.
