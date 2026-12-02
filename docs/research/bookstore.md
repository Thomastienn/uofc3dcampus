# UCalgary Bookstore interior

Evidence behind the fit-out in `viewer/src/interior/bookstoreProps.ts` and `models/_interior/build_bookstore.py`.
Read 2026-12-02. Images were only looked at; none is stored or committed.

## Sources

| Source | What it shows |
| --- | --- |
| [Google Maps place photo](https://www.google.com/maps/search/University+of+Calgary+Bookstore+MacEwan) by Alexander Teh, Aug 2022 | The entrance from outside: wide opening, sensor pedestals; left, tills with a wooden counter, stacked red baskets and queue posts; ahead, a stand of coloured bottles, green tops on racks, a hanging "lab coats, safety glasses & notebooks" board; right, wooden tables with books, a wooden desk, slatwall with a hoodie and tee, a grey tiled counter, red backpacks |
| [UCalgary 360 video "Part 4: UCalgary Bookstore"](https://www.youtube.com/watch?v=U4O4Y2sZ1Ms), "Choose UCalgary", uploaded about 7 years ago | Just inside the entrance: counter round a white column, inclined wall shelves beside the opening, a table of red drinkware, stepped wooden shelves of folded tops, slatwall with caps and apparel, a wire card spinner, a red barrel, low wooden display tables with boxed goods, a screen on a stand, a red wall far back |
| [Bookstore Facebook photos](https://www.facebook.com/UofCalgaryBookstore/photos) | Product close-ups with apparel racks behind; nothing placeable |
| [shop.ucalgary.ca, About Us](https://shop.ucalgary.ca/about-us/about-us) | Lower level of MacEwan Student Centre; departments: textbooks, clothing and gifts, supplies, general reading, custom goods |
| [Students' Union, Bound & Copied](https://su.ucalgary.ca/programs-services/student-services/bound-copied/) (search result text) | A separate Students' Union print shop below the food court, across from OPA! |

Credits: Alexander Teh (Google Maps photo), University of Calgary and its student tour guides (360 video),
UCalgary Bookstore.

## Room

- The fit-out fills plan room MSC 170 (about 1400 m2), which holds the campus map point.
- MSC 155 (about 175 m2, with small rooms 155A to 155J) is next to it with a door into 170. The bookstore contact
  page has given 155 as the address. It is not furnished: no image shows what is in it.
- The main entrance is taken to be the three plan doors on the south side of 170. This matches the wide opening in
  the photo, but no source labels the doors.
- Bound & Copied keeps its campus map point north-east of 170, which agrees with the Students' Union description.
  It was not refitted.

## Layout

Positions are approximate. Zones are placed from the directions seen in the photo and the video, relative to a person
walking in.

| Zone | Fixtures |
| --- | --- |
| Entrance | two sensor pedestals, name board |
| Left | three tills along the aisle by the first column, baskets, queue posts, wooden desk |
| Right | inclined wall shelves, drinkware table, book table, wooden desk, slatwall displays, grey counter, card spinner with barrel |
| East wing | stepped shelves of folded tops, rails and round racks, slatwall with caps, tops and backpacks |
| Middle | bottle stand, racks, a few low display tables with boxed goods, screen |
| Back | notebook and supply shelving, lab coat rail |

How many of each fixture stand on the floor is an estimate: the images show these types repeating, but not a count.

## Not verified

- **Textbook and general-reading shelving.** The store sells both, but no image seen shows where the shelving stands
  or what it looks like, so there is none beyond the book tables and inclined shelves at the front.
- The west and north-west of the room, the south of the east wing and the arm toward MSC 150 are left bare.
- The east wing's depth and the back of the store are inferred from distant views.
- The red wall seen far back in the video is not modelled: which side it is on is unknown.
- A tech counter, the custom-goods area and the Starbucks sign seen in the video are not modelled.
- Imagery dates from about 2019 and 2022; the layout may have changed since.
- Left out on purpose: mannequins and torso forms, people, posters, signs with slogans, logos and sale or seasonal
  displays.

## Not reached

- virtualtour.grad.ucalgary.ca lists MacEwan Hall panoramas, but they did not render in a headless browser. A request
  to guess its data API was blocked by the session's permission check and was not pursued.
- A UCalgary News page on the bookstore expansion refused the fetch (403).
- A 2018 UCalgary News item reports a renovation in August 2018 (seen only as a search result).
