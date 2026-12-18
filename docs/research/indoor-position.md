# Indoor position from a web page

Research note for campusfinder (web only, iOS Safari + Android Chrome, UCalgary main campus).
Question: the you-are-here dot is 15–40 m off indoors and jumps. Why, and what can a web page do about
it without beacons, Wi-Fi scans, a barometer, the raw magnetometer or the camera?
Companion note for the floor: [floor-detection.md](floor-detection.md).

Sources checked 2026-12-10. Anything not confirmed against a primary source is marked **unverified**.
Every accuracy figure for dead reckoning below comes from native apps, which get unrounded sensors at
50–100+ Hz. No peer-reviewed test of dead reckoning in a browser was found.

## TL;DR

- **15–40 m indoors is what phones measure, not an app bug.** Indoors the fix comes from the OS's
  Wi-Fi and cell database lookup. NIST measured a median error of 8–19 m (Android) and 15–27 m (iOS)
  in Wi-Fi-equipped buildings, with a 95th percentile of 33–109 m.
- **A page cannot make the OS fix better.** No option or setting gets under that. Smoothing removes
  jitter, not the offset.
- **`coords.accuracy` is a 68% radius (1 sigma), not 95%.** The W3C spec changed in November 2026 to
  match what iOS and Android always reported. The true position is outside the drawn disc about one
  time in three; about 2× the radius covers 95%.
- **Map alignment is not the cause.** Datum differences are under 2 m. Our plans are fitted to
  OpenStreetMap footprints, which can be a few metres off the imagery; worth one outdoor check.
- **What does work: stop using the indoor fix for position.** Start from the entrance door (known
  from the last good outdoor fix), count steps, and move the dot only along the navigation graph,
  choosing the branch at each junction from how the phone turned. Published native results: median
  2.6 m with a known start. Expect worse in a browser until measured.
- **Dead reckoning without the map is unusable** (11–30 m error over a couple of hundred metres).
  Compass heading indoors is the weak part; the gyroscope plus corridor directions replace it.
- **No one ships this in a mobile web page.** Mappedin's web SDK has a step-based option in its type
  declarations; two small hobby repos exist. No library to adopt.

## Why the fix is off indoors

- Android Chrome reads the Google Play services fused location provider (FLP); it uses the framework
  `LocationManager` only when Play services is missing
  ([chrome_content_browser_client.cc](https://github.com/chromium/chromium/blob/main/chrome/browser/chrome_content_browser_client.cc),
  [LocationProviderFactory.java](https://github.com/chromium/chromium/blob/main/services/device/geolocation/android/java/src/org/chromium/device/geolocation/LocationProviderFactory.java)).
  iOS Safari reads `CLLocationManager`
  ([CoreLocationGeolocationProvider.mm](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/platform/cocoa/CoreLocationGeolocationProvider.mm)).
- With satellites blocked, both fall back to Wi-Fi and cell
  ([Apple](https://support.apple.com/en-us/102515),
  [Android](https://developer.android.com/develop/sensors-and-location/location/battery)). Wi-Fi
  positioning looks up the stored locations of the access points the phone hears
  ([Rye & Levin, IEEE S&P 2024](https://arxiv.org/abs/2405.14975)). It knows nothing about walls.
- Measured indoors, surveyed ground truth, four Wi-Fi-equipped buildings, native APIs, 2018 phones
  ([NIST, WCNC 2019](https://www.nist.gov/document/indoor-localization-accuracy-major-smartphone-location-apps)):

  | Horizontal error | Android FLP (Pixel XL) | iOS Core Location (iPhone 8) |
  | --- | --- | --- |
  | Mean | 15.5–25.5 m | 17.0–33.2 m |
  | Median | 8.2–18.9 m | 14.9–26.5 m |
  | 95th percentile | 32.7–55.3 m | 38.4–109.3 m |

- In a building with almost no Wi-Fi or cell signal, both platforms froze at the last outdoor fix
  (same paper). A dot that stays at the door while the user walks is this.
- Android FLP gave at most one fix a second and often no new fix at a test point; Core Location always
  answered (same paper).
- Stored access point locations can be wrong: 0.06% of them moved more than 1 km in a month
  (Rye & Levin). A fix that snaps to one access point's stored spot fits the mechanism but was not
  measured: **unverified**.
- Just outside tall buildings, reflected satellite signals put fixes on the wrong side of a street.
  Android corrects this with 3D building models in 3850+ cities
  ([Android blog 2020](https://android-developers.googleblog.com/2020/12/improving-urban-gps-accuracy-for-your.html));
  Calgary coverage **unverified**. This matters to us because the entry anchor uses the last outdoor
  fix by the wall.
- Android already fuses "inertial navigation from the accelerometer, gyro and compass"
  ([GPS World 2018](https://www.gpsworld.com/how-to-achieve-1-meter-accuracy-in-android/)); the NIST
  numbers include it. iOS does real indoor positioning only in venues the owner surveyed for Apple
  (see floor-detection.md).
- Ceiling without surveying the building: the best research app in the NIST test (motion sensors,
  Wi-Fi, known access point positions) reached a mean of 17.66 m against FLP's 18.74 m. Filtering raw
  fixes will not reach room level.

## What `coords.accuracy` means

- W3C changed the definition from 95% to 68% confidence (1 standard deviation):
  [w3c/geolocation#239](https://github.com/w3c/geolocation/pull/239), merged 2026-11-05, because "68%
  ... is the usual confidence interval provided (iOS/macOS and Android)". It is in the
  [Candidate Recommendation Draft of 2026-11-18](https://www.w3.org/TR/geolocation/).
- Android `getAccuracy()` is the 68th-percentile radius
  ([Location](https://developer.android.com/reference/android/location/Location)); Chromium passes it
  through unchanged.
- iOS `horizontalAccuracy` is documented only as a "radius of uncertainty". An Apple engineer says it
  holds the true position about 63–68% of the time, and 1.73× gives about 95%
  ([forum 699996](https://developer.apple.com/forums/thread/699996)). WebKit passes it through.
- Whether the reported radius is honest indoors: **unverified**. No study comparing reported and true
  indoor error was found. The frozen fixes above suggest it can be overconfident.

## Options and settings

| Setting | Effect | Source |
| --- | --- | --- |
| `enableHighAccuracy: true` (we set it) | Android: high-accuracy priority, 500 ms interval. iOS: best accuracy instead of 100 m. | [LocationProviderGmsCore.java](https://github.com/chromium/chromium/blob/main/services/device/geolocation/android/java/src/org/chromium/device/geolocation/LocationProviderGmsCore.java), CoreLocationGeolocationProvider.mm |
| `maximumAge` | WebKit serves a cached fix only when it is non-zero and the fix is newer. Chromium hands a new watcher its last cached fix at once, so check `timestamp`. | [Geolocation.cpp](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/Modules/geolocation/Geolocation.cpp), [geolocation_provider_impl.cc](https://github.com/chromium/chromium/blob/main/services/device/geolocation/geolocation_provider_impl.cc) |
| iOS Precise Location off | Fixes are blurred to a region about 5 km across, with a large `accuracy`. | [WWDC20 10660](https://developer.apple.com/videos/play/wwdc2020/10660/) |
| Chrome Android approximate location (since May 2026) | A user can give a site approximate location only. | [Google blog](https://blog.google/products-and-platforms/products/chrome/approximate-location-chrome-on-android/) |
| Android Location Accuracy off | GPS and device sensors only: no Wi-Fi or cell positioning indoors. | [Android Help](https://support.google.com/android/answer/3467281) |
| Wi-Fi on but not connected | Should be enough, since positioning scans for access points. **Unverified.** | none |
| `coords.speed`, `coords.heading` | Direction of travel from the OS, null when still. Indoor use **unverified**; assume unusable. | [W3C](https://www.w3.org/TR/geolocation/) |

## Map alignment

- WGS84 (what the phone reports) and NAD83(CSRS) (Canadian survey data) differ by about 1.5 m
  horizontally in Canada
  ([Craymer 2006](https://mcraymer.github.io/nets/nad83csrs/nad83evolution.pdf)). Negligible here.
- Geometry traced from imagery carries the imagery's offset, which varies by place and shifts tall
  buildings by parallax ([OSM wiki](https://wiki.openstreetmap.org/wiki/Using_Imagery)). Our floor
  plans are fitted to OSM footprints (`scripts/build_layout.py`, `scripts/anchor.py`), so they inherit
  it. Size on campus: **unverified**. Check: stand at 3–4 building corners under open sky, average the
  fixes for a minute each, compare with the map.

## What the app does today

Read from the code on `main` at `800b710`.

- `map/location/here.ts` draws the dot at the raw fix with a disc of radius `accuracy`. That disc is
  the 68% radius. The comment in `gps.ts` still says 95%.
- `map/location/floorTrack.ts` anchors the floor at the entrance nearest the last good outdoor fix,
  then uses the indoor fix only to say "near a stair or elevator" within 35 m.
- `route/walkthrough/follow.ts` snaps the dot to the active route: the nearest route point within the fix's
  `accuracy` (at least 10 m), searched 15 m back and 80 m ahead. It moves only when a fix arrives, so
  it inherits the fix's lag and freezes.
- `map/location/motion.ts` already detects steps (for stairs) and elevator rides from DeviceMotion, and
  integrates gyroscope yaw about the vertical.
- `dev/record.ts` (`?dev`) records fixes, motion at 20 Hz and tracker events. It does not record
  compass heading, `speed`, `heading` or a ground-truth mark.
- With no route, nothing constrains the dot indoors.

### Built since (2026-12-10)

Recommendations 1 to 5 below are now in the viewer (`viewer/src/map/location/reckon.ts`, wired in `floorWatch.ts`):

- The dot is dead-reckoned on the nav graph from the door walked in by, or from an "I'm here" tap on a room's card
  (the cold start). Each detected step moves it 0.7 m along walk edges; a turn (gyro yaw) snaps it to the nearest
  matching edge within reach, which also resets the step-length error. The compass only picks the first edge.
- A stair bout or an elevator ride moves the spot to that stair or elevator.
- An indoor fix never moves the spot. Three fixes over 10 s, each farther from the spot than twice the fix radius
  plus the spot's own, drop it: the dot goes back to the raw fix.
- On a route, the walker snaps to the route from the reckoned spot, so steps advance it.
- The accuracy disc is drawn at twice `coords.accuracy`.
- The `?dev` recorder also keeps compass headings, steps, reckoned spots, the fix's `speed` and `heading`, and each
  "I'm here" tap as a ground-truth mark with what the spot and the fix said at that moment.

One hypothesis only, no particle filter. Every constant in `reckon.ts` is a guess. Simulated only, on the real graphs
of seven buildings (352 walks from a door to a room; step length 0.60 to 0.85 m against the assumed 0.7 m, gyro drift
and noise, a walker who cuts corners): median error 1.3 m, 95th percentile 17 m, 15% of walks given up as lost. The
simulated walker never re-grips the phone and its steps are all detected, so a real walk will do worse. Nothing is
measured on a phone yet.

## Dead reckoning: what the literature says

Dead reckoning: start from a known point, add each step's length along the current heading.

### Without a map

- Step counting is reliable: under 3% error across 27 people and 6 phone placements
  ([Brajdic & Harle 2013](https://www.cl.cam.ac.uk/~rkh23/site/publication/pub37)); 98% at only 24 Hz
  ([UnLoc, MobiSys 2012](https://synrg.csl.illinois.edu/papers/unloc.pdf)).
- Step length: measured mean 0.73 m, SD 0.077 m
  ([Jackermeier & Ludwig 2018](https://epub.uni-regensburg.de/40057/1/main_revision.pdf)). Hand-held
  distance error is 2.5–5% of distance, up to 8–9% for some users with one setting for everyone
  ([Renaudin, Susi & Lachapelle 2012, University of Calgary](https://pmc.ncbi.nlm.nih.gov/articles/PMC3444061)).
- Heading is the problem. Compass error is about 26° at the 75th percentile even with the phone held
  along the walking direction
  ([WalkCompass](https://sinrgwebpage.web.illinois.edu/papers/walkcompass.pdf)). Steel floors and
  wide corridors bend the field
  ([Woodman & Harle 2008](https://www.cl.cam.ac.uk/research/dtg/www/files/publications/public/ojw28/Main-PersonalRedist.pdf),
  [Tsai et al. 2024](https://arxiv.org/abs/2401.08021)).
- Result with no map: mean error 11.5 m over a 182 m route (Jackermeier); 22 m off after a 1084 m
  walk ([Tian et al. 2015](https://pmc.ncbi.nlm.nih.gov/articles/PMC4721747/)). UnLoc calls it
  "completely unusable".

### With a map

| Approach | Accuracy | Cost | Source |
| --- | --- | --- | --- |
| Snap dead reckoning to navigation-graph edges, known start | Median 2.60 m, mean 4.39 m; correct route segment 77% (88% within 2.5 m) | A few particles on edges | Jackermeier & Ludwig 2018 |
| Grid graph (0.8 m cells) with Viterbi decoding | RMS 1.14–1.83 m; correct room 93–100% | 10 ms per step on a 2012 phone | [MapCraft, IPSN 2014](https://www.cs.ox.ac.uk/files/6677/MapCraftPublishedIPSN14.pdf) |
| Particle filter with walls, unknown start | Under 1 m at the end of a walk; needs 80–100 steps and a turn to settle | Thousands of particles | [Zee, MobiCom 2012](https://modernmobile.cs.washington.edu/docs/zee.pdf) |
| Particle filter with walls plus route projection, phone in pocket | "Errors of up to 2-3 meters should be expected" | 500 particles | Tsai et al. 2024 |
| Particle filter, floor plan, sparse known points | 1.36 m after 1084 m (22.08 m without) | not stated | Tian et al. 2015 |

- The graph method fails mostly at junctions: missed or late turns. Adding diagonal "corner-cut" edges
  at one junction raised the score just after it from 0.13 to 0.36 (Jackermeier).
- Turns are what pin the position down: Zee's error collapses at the first turns. "Resetting the
  position at strategically chosen decision points significantly improves positioning accuracy"
  (Jackermeier).
- Known spots reset the drift: entrances, stairs and elevators (UnLoc). Elevator detection from the
  accelerometer alone had 0.6% false positives and no misses over 22 traces (UnLoc). Steps counted
  between two known spots calibrate the user's step length (UnLoc).

### What to do with the coarse indoor fix

- No paper tests fusing 15–40 m fixes. All published fusion uses Wi-Fi fingerprinting at about 3 m.
- Woodman & Harle use Wi-Fi only to bound the starting area, never as a position measurement.
- Our reading: a 15–40 m fix is worse than a running map-constrained estimate, so averaging it in
  would pull the dot off a correct corridor. Use it as a bound ("the estimate is far outside 2× the
  radius for a while: start over") and as the outdoor reset. This is an inference, not a measured
  result.

### On a route

- Matching steps to the expected route is established:
  [FootPath (2011)](https://www.comsys.rwth-aachen.de/fileadmin/papers/2011/2011-IPIN-bitsch-footpath.pdf)
  advances along the route edge while the step heading is within 42° of it, and looks ahead for the
  next matching edge after 5 mismatching steps. Pitfalls: lag when the assumed step is too short, and
  jumping ahead on a chance heading match.
- Tsai et al. stop re-assigning the route segment within 1.5 m of a junction.

## Browser limits

- Values are rounded to 0.1 m/s², 0.1°/s and 0.1° ([W3C](https://www.w3.org/TR/orientation-event/);
  Chromium [platform_sensor_util.h](https://chromium.googlesource.com/chromium/src/+/main/services/device/generic_sensor/platform_sensor_util.h)).
  Whether Safari rounds: **unverified**. Effect of 0.1°/s rounding on integrated yaw: untested.
- Rate: 60 Hz in Chrome
  ([device_sensor_event_pump.h](https://chromium.googlesource.com/chromium/src/+/main/third_party/blink/renderer/modules/device_orientation/device_sensor_event_pump.h));
  60 Hz on iOS as of 2015 ([WebKit bug 145814](https://bugs.webkit.org/show_bug.cgi?id=145814)),
  current value **unverified**. Enough for steps.
- Events stop when the page is hidden or the screen locks. Tracking in a pocket is impossible; the
  phone must be in the hand with the page open (Screen Wake Lock helps).
- Android: `deviceorientationabsolute` is the magnetometer-fused rotation vector; plain
  `deviceorientation` is the game rotation vector (gyroscope and accelerometer only, no magnetic
  disturbance, drifts slowly)
  ([PlatformSensorProvider.java](https://chromium.googlesource.com/chromium/src/+/main/services/device/generic_sensor/android/java/src/org/chromium/device/sensors/PlatformSensorProvider.java)).
  The second is the better source for turns.
- iOS: `webkitCompassAccuracy` gives a ± figure in degrees
  ([MDN](https://developer.mozilla.org/en-US/docs/Web/API/DeviceOrientationEvent)); whether it tracks
  the real error indoors is **unverified**.

## Other ways in, and why not

| Option | Android Chrome | iOS Safari | Note |
| --- | --- | --- | --- |
| QR code holding a URL, read by the phone's camera app | Yes | Yes | Known spot with no API. See floor-detection.md. |
| Web NFC | 89+ | No | A plain URL tag may still open the site on both: **unverified**. |
| Web Bluetooth beacon scanning | Flag only | No | |
| WebXR | 79+ | No | No geospatial anchors on the web. |
| ARCore Geospatial / visual positioning | No web SDK | No web SDK | [Google](https://developers.google.com/ar/develop/geospatial) |
| Wi-Fi round-trip-time ranging | Native only | No | [Android](https://developer.android.com/develop/connectivity/wifi/wifi-rtt) |

Browser support from MDN browser-compat-data `main`, 2026-12-10.

## Existing web code

No mature browser library exists.

| Name | Licence | State | What it is |
| --- | --- | --- | --- |
| [`@mappedin/blue-dot`](https://developer.mappedin.com/web-sdk/blue-dot) | Proprietary | Current | Type declarations show a device-motion step option with step length and smoothed heading. Use in production web: **unverified**. |
| [hsk-27/indoor-navigation](https://github.com/hsk-27/indoor-navigation) | MIT | Pushed 2026-12, 1 star | React app: steps plus graph-constrained position. README claims only. |
| [Pegasus47/non-gps-positioning](https://github.com/Pegasus47/non-gps-positioning) | None | Pushed 2026-12, 0 stars | Phone page: steps plus heading, stops at walls. |
| [MaximilianBuegler/node-pedometer](https://github.com/MaximilianBuegler/node-pedometer) | MIT | Last 2022 | Step counter over arrays. |

`motion.ts` already has a step detector, so none of these saves work.

## Showing uncertainty

- Google Maps: the light-blue circle means "anywhere inside"; a grey dot means last known position
  ([Google](https://support.google.com/maps/answer/2839911)).
- Mappedin hides the dot when accuracy is worse than 50 m and greys it after 30 s without a fix
  ([docs](https://developer.mappedin.com/web-sdk/blue-dot)).
- A per-fix error display helped users find targets; a fixed radius did not
  ([Dearman et al. 2007](https://www.dgp.toronto.edu/~dearman/papers/2007-ErrorEstimation-UBICOMP.pdf)).
- Under poor GPS, users preferred a landmark-based display and rated it most helpful for judging where
  they were ([Ranasinghe et al. 2019](https://doi.org/10.1145/3338286.3340128), abstract only). This
  supports "in ENG, came in by the north door" over a dot in the wrong room.

## Recommendations

Smallest effective step first. Step 2 is the one that fixes "really off".

1. **Honest display.** Indoors, when the radius is larger than the rooms around it, do not place a dot
   in a room: show the building and the entry door, keep the disc, grey the dot when the last fix is
   old. Treat `accuracy` as 68%: anything that asks "could the user be here" should test against about
   2× the radius. Drop fixes with an old `timestamp`; a radius of about 1 km or more means approximate
   permission, so ask for precise location.
2. **Graph dead reckoning from the entry door.** Start at the entrance `floorTrack.ts` already finds.
   Each detected step moves the dot a fixed 0.7 m along the current navigation-graph edge. At a
   junction, take the branch whose direction matches the turn measured by the gyroscope. The compass
   only picks the first edge; after that, corridor directions correct the heading. Add corner-cut
   edges at junctions. Evidence: median 2.6 m native (Jackermeier).
3. **On a route, advance by steps as well as fixes.** `follow.ts` already snaps to the route; steps
   between fixes remove the lag and the freezes. Hold the segment choice near junctions; call
   off-route after several steps heading the wrong way.
4. **Resets at known spots.** A detected turn snaps to the nearest junction ahead or behind. An
   elevator ride or stair flight (already detected) snaps to that shaft. Steps from the door to the
   first turn calibrate step length.
5. **Indoor fix as a bound only.** Start over when a good fix returns (the user is outside), or when
   the estimate has been well outside 2× the radius for some time. Never average it in.
6. **Particle filter with walls** only if 2–4 fail in atria and large rooms, where the graph has no
   corridor to follow.

Not recommended: smoothing or Kalman filtering of raw indoor fixes as the fix for position (it
removes jitter, not the 15–40 m offset; on phone GPS a Kalman filter was not clearly better than a
moving average, [Eliasson 2014](https://www.diva-portal.org/smash/get/diva2:743775/FULLTEXT01.pdf));
free dead reckoning without the graph; compass-only heading; datum correction.

Limits that stay whatever we build: a user who opens the page already inside has no start point (the
coarse fix gives the building only), and tracking stops when the phone is locked or pocketed.

## Measure on campus first

The `?dev` recorder needs compass heading (`webkitCompassHeading`, absolute `alpha`,
`webkitCompassAccuracy`), relative orientation, `coords.speed` and `coords.heading`, and a button that
marks a known spot.

1. At surveyed indoor points (door, junction, stair landing): is the true position inside the
   `accuracy` radius, and inside 2×? How often does the fix jump or freeze? Both platforms.
2. Real `devicemotion` rate, jitter and value step on each platform.
3. Step count error over 200 counted steps, phone held in front as when reading the map.
4. Step length over a 40 m corridor: fixed 0.7 m against the user's own.
5. Gyroscope yaw drift over 5 minutes, and how many 90° turns are caught, with the browser's rounding.
6. Compass heading against a known corridor direction in three buildings, including a steel-heavy one.
7. End to end: a 150–200 m indoor route with four or more turns, scored by "right graph edge after
   each junction", not metres.
8. Outdoor corner check for footprint offset (Map alignment, above).

## Not checked

- Current WebKit sensor source (fetch blocked), Apple Maps indoor display, Hilsenbeck et al. 2014.
- The NIST indoor numbers are from 2018 phones and OS versions; current behaviour may differ.
- The 2.5–4.5 m expectation for graph dead reckoning in a browser is extrapolated from native studies.
