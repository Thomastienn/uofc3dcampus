# Floor detection from a web page

Research note for campusfinder (web only, iOS Safari + Android Chrome, UCalgary main campus).
Question: how can the page tell which floor the user is on, especially when the user is already
inside a building, did not have the page open on entry, and does not know the floor?
Rejected inputs: floor picker, typing a room number, "which room do you see", camera sign reading.

Sources checked 2026-12-01. Browser-engine claims cite Chromium `main` and WebKit `main` source and
MDN browser-compat-data (BCD) v8.1.11. Anything not confirmed against a primary source is marked
**unverified**.

## TL;DR

- **No web API exposes the barometer.** No W3C spec exists, the old Atmospheric Pressure proposal
  was dropped, and Chromium's sensor enum has no pressure type. The Compute Pressure API reports CPU
  load, not air pressure. The barometer is the sensor most floor-detection research relies on, so
  most published methods cannot run in a browser.
- **Wi-Fi scans, cellular data, BLE scanning and the raw magnetometer are not available on iOS
  Safari.** On Android Chrome, magnetometer and BLE scanning are behind flags. Radio and magnetic
  fingerprinting, the main barometer-free methods in the literature, cannot be built as a normal web
  app.
- **GPS altitude cannot tell floors apart indoors.** In a semi-indoor test, the phone chipset's own
  fix had a mean vertical error of about 22 m (derived from the paper's numbers). A storey is about
  4 m. Android Chrome never fills in `altitudeAccuracy`.
- **The accelerometer (DeviceMotion) works on both platforms and can detect elevator rides well**
  (97% up and 94% down in one study). Accelerometer-only stair detection is weak (44–61% per
  window). Both measure relative floor changes only.
- **Floors stay accurate after a known start.** Anchor the floor at the entrance door (from GPS and
  our door data), then count elevator and stair transitions, restricted to elevator and stair
  locations in our navigation graph. Papers that use this pattern report 85–99%, but they all had a
  barometer and/or Wi-Fi. A browser has only the accelerometer, so expect lower numbers until we
  test on real phones.
- **A browser cannot get the absolute floor from a cold start without infrastructure.** One partial
  exception: iOS Safari has a non-standard `coords.floorLevel`, filled only in buildings that the
  owner has surveyed for Apple indoor positioning. Whether any UCalgary building is enrolled is
  unverified.
- **Best fallback for a lost user is to narrow the candidates without asking.** Keep one estimate
  per floor and remove impossible ones using floor footprints, walked-path shape against floor
  plans, elevator and stair moves past the top or bottom floor, and the floor of whichever door the
  user leaves by. Show "Floor 2 or 3" until only one floor remains.
- **Production indoor maps do not do this in the browser either.** Google's help page tells users
  to pick the level. Situm offers positioning only in its mobile apps. MazeMap's web blue dot needs
  the campus Wi-Fi network to locate the phone (Cisco Spaces plus an on-site server). Apple
  positioning in Safari needs the owner to run Apple's Wi-Fi survey.

## Signals

"Web" = usable by an ordinary HTTPS page without browser flags.

| Signal | iOS Safari | Android Chrome | Permission | Use for floor | Evidence |
| --- | --- | --- | --- | --- | --- |
| Barometer / air pressure | No | No | n/a | Would be the best relative-floor sensor. Not available on the web. | No spec on the [DAS roadmap](https://www.w3.org/das/roadmap); barometer proposals marked discontinued ([w3c/web-roadmaps#187](https://github.com/w3c/web-roadmaps/pull/187)); open request with no response ([geolocation-sensor#43](https://github.com/w3c/geolocation-sensor/issues/43)); Chromium `SensorType` has no pressure entry ([sensor.mojom](https://chromium.googlesource.com/chromium/src/+/main/services/device/public/mojom/sensor.mojom)) |
| Compute Pressure API | No | No (desktop Chromium only per BCD) | none | None: it reports CPU state (`"cpu"` source only) | [Compute Pressure spec](https://www.w3.org/TR/compute-pressure/); BCD `PressureObserver` |
| `coords.altitude` | Yes, set only when `CLLocation.verticalAccuracy ≥ 0`. Apple documents the value as height above mean sea level, but the W3C spec asks for ellipsoid height. | Yes, if Android `hasAltitude()`. WGS84 ellipsoid height. | geolocation | Indoors the error is many times a storey height, so it is no use for floors. | WebKit [GeolocationPositionDataCocoa.mm](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/Modules/geolocation/cocoa/GeolocationPositionDataCocoa.mm); Apple [CLLocation.altitude](https://developer.apple.com/documentation/corelocation/cllocation/altitude); Chromium [LocationProviderAdapter.java](https://chromium.googlesource.com/chromium/src/+/main/services/device/geolocation/android/java/src/org/chromium/device/geolocation/LocationProviderAdapter.java); Android [Location.getAltitude](https://developer.android.com/reference/android/location/Location#getAltitude()); [W3C Geolocation §9.2](https://www.w3.org/TR/geolocation/#altitude-and-altitudeaccuracy-attributes) |
| `coords.altitudeAccuracy` | Yes (`verticalAccuracy`) | **Always null.** Chromium passes no vertical accuracy across JNI. | geolocation | Could flag an unusable altitude on iOS only | [location_api_adapter_android.cc](https://chromium.googlesource.com/chromium/src/+/main/services/device/geolocation/location_api_adapter_android.cc) (sets altitude, accuracy, heading and speed only) |
| Is iOS altitude barometer-assisted? | **Unverified.** Apple's CLLocation docs do not say. Barometric altitude is documented only for native CoreMotion `CMAltimeter`. | n/a | | | [CMAltimeter](https://developer.apple.com/documentation/coremotion/cmaltimeter) |
| `coords.floorLevel` (non-standard) | Yes in WebKit source. Gated by `GeolocationFloorLevelEnabled`, which defaults to `true`. Copied from `CLLocation.floor`. Not tested on a device. | No | geolocation | **Absolute floor**, but only in venues surveyed for Apple indoor positioning (0 = ground floor). | [GeolocationCoordinates.idl](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/Modules/geolocation/GeolocationCoordinates.idl); [Settings.yaml](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/page/Settings.yaml); [WebKit bug 178173](https://bugs.webkit.org/show_bug.cgi?id=178173); [CLFloor.level](https://developer.apple.com/documentation/corelocation/clfloor/level); [Apple Indoor Maps Program](https://register.apple.com/resources/indoor/program/indoor_maps) |
| `coords.accuracy` (horizontal) | Yes | Yes | geolocation | Indoor/outdoor hint and building ID. The web does not expose satellite count or C/N0. | [W3C Geolocation](https://www.w3.org/TR/geolocation/#coordinates_interface) (`GeolocationCoordinates` has no satellite or signal fields) |
| DeviceMotionEvent (accelerometer, gyroscope) | Yes. `requestPermission()` needs a user tap. | Yes | iOS prompt; Chrome Android has `requestPermission` since 152 per BCD | Elevator rides and step counting: relative floor changes and path shape | [MDN requestPermission](https://developer.mozilla.org/docs/Web/API/DeviceMotionEvent/requestPermission_static); [DeviceOrientation spec](https://w3c.github.io/deviceorientation/) |
| DeviceOrientationEvent (compass heading) | Yes (`webkitCompassHeading`) | Yes (`deviceorientationabsolute`) | same as above | Heading for walked-path tracking. Gives orientation angles only, not field strength. | BCD; [DeviceOrientation spec](https://w3c.github.io/deviceorientation/) |
| Generic Sensor `Accelerometer` / `Gyroscope` | No | Yes (67+) | `accelerometer`/`gyroscope` permission (prompting behaviour **unverified**) | Same data as DeviceMotion | BCD ([MDN Accelerometer](https://developer.mozilla.org/docs/Web/API/Accelerometer)) |
| `Magnetometer` (raw field) | No. WebKit will not implement it. | Flag only (`SensorExtraClasses` = experimental) | n/a | Magnetic fingerprinting needs this | [WebKit tracking prevention](https://webkit.org/tracking-prevention/#anti-fingerprinting); [magnetometer.idl](https://chromium.googlesource.com/chromium/src/+/main/third_party/blink/renderer/modules/sensor/magnetometer.idl); [runtime_enabled_features.json5](https://chromium.googlesource.com/chromium/src/+/main/third_party/blink/renderer/platform/runtime_enabled_features.json5) |
| `AmbientLightSensor` | No. WebKit will not implement it. | Flag only | n/a | Indoor/outdoor only | [chromestatus 5298357018820608](https://chromestatus.com/feature/5298357018820608); same sources as above |
| Web Bluetooth `requestLEScan` (passive BLE scan) | No. WebKit will not implement Web Bluetooth. | Flag only (`WebBluetoothScanning` = experimental). chromestatus says "Enabled by default", but Blink source contradicts it. | n/a | Beacon fingerprinting would need this plus beacons | [bluetooth.idl](https://chromium.googlesource.com/chromium/src/+/main/third_party/blink/renderer/modules/bluetooth/bluetooth.idl); [chromestatus 5346724402954240](https://chromestatus.com/feature/5346724402954240); [WebKit tracking prevention](https://webkit.org/tracking-prevention/#anti-fingerprinting) |
| Wi-Fi scan, cellular cell IDs, RSSI | No | No | n/a | Main barometer-free floor signal in research. Not available on the web. | No API exposes them. The Network Information API reports only connection type and speed ([spec](https://wicg.github.io/netinfo/)), and WebKit will not implement even that ([tracking prevention](https://webkit.org/tracking-prevention/#anti-fingerprinting)). |
| Microphone (`getUserMedia`) | Yes | Yes | mic prompt | Acoustic room fingerprints (needs a per-room survey) | BCD; papers below |
| WebXR `immersive-ar` | No | Yes (ARCore) | XR session plus camera | Tracks visual movement, so it could measure height change, but it uses the camera and needs the phone held up | BCD (`XRSystem`: Safari iOS false, Chrome Android 79) |
| Screen Wake Lock | Yes (18.4+) | Yes (84+) | none | Keeps the page visible so sensor events keep arriving | BCD |

Platform constraint: Geolocation updates and DeviceOrientation/Motion events are delivered only to
visible documents
([Geolocation §6.5](https://www.w3.org/TR/geolocation/#request-a-position);
[DeviceOrientation spec](https://w3c.github.io/deviceorientation/): "fire events only when … visibility
state is visible"). A web page cannot track floor changes it did not see. That is why the "lost
user" case exists at all.

## Papers

"Web?" means the method can run on browser-exposed signals only.

| Work | Method | Reported result | Sensors | Web? |
| --- | --- | --- | --- | --- |
| [FTrack, PerCom 2012](https://doi.org/10.1109/percom.2012.6199843) ([PDF](https://taogu.site/pub/paper/FTrack-%20Infrastructure-free%20Floor%20Localization%20via%20Mobile%20Phone%20Sensing.pdf)) | Accelerometer detects elevator rides (duration) and stair walking (step count). Crowd "encounters" between phones learn a table mapping duration or steps to floors. | ~90% after 2 h, 97% after 3 h; 10 users, 10-floor building | Accelerometer, plus **Bluetooth RSSI** for encounters | Partly. Elevator and step sensing work in a browser; encounters do not. The paper says it "works provided that the initial floor level of a user is known in advance" or the user meets someone whose floor is known. We already know storey heights, so we do not need the crowd-learned table. |
| [Multi-floor PDR with backtracking particle filter, Sensors 2021](https://doi.org/10.3390/s21134565) / [IPIN 2021](https://doi.org/10.1109/ipin51156.2021.9662470) | Viterbi floor tracking: accelerometer for elevators, barometer for stairs, Wi-Fi RSS model. Particles outside stairwells or elevators are down-weighted when a transition is detected. | 99.1% real-time, 99.7% batch; Wi-Fi RSS alone 91%. Accelerometer elevator detection: 97% up, 94% down (confusion matrix). 7 floors, 116 min. | Accelerometer, barometer, Wi-Fi | Elevator detector and map constraint: yes. Stairs (barometer) and Wi-Fi: no. |
| [WISDM, SensorKDD 2010](https://www.cis.fordham.edu/wisdm/includes/files/sensorKDD-2010.pdf) | Activity recognition from accelerometer only, 10 s windows | Upstairs 59.3–61.5%, downstairs 44.3–55.5% (J48 and MLP); often confused with each other | Accelerometer | Yes. Shows stair detection from the accelerometer alone is weak without map constraints. |
| [Floor ID with magnetic field, Sensors 2019](https://doi.org/10.3390/s19112538) | Magnetic fingerprint database per floor, compared to live readings | 87–89% (S8 89.24%), 90–91% with floor-change module; barometer baseline 86.39%, Wi-Fi 78.08% | Raw magnetometer, plus a per-floor survey | No. Needs the raw magnetometer: never on iOS, flag-only on Chrome. |
| [SkyLoc, PerCom 2007](https://doi.org/10.1109/percom.2007.37) | GSM fingerprint | 73% exact floor, 97% within 2 floors | Cellular radio | No |
| [Barometer floor positioning, Geo-spatial Inf. Sci. 2019](https://doi.org/10.1080/10095020.2019.1631573) | "Entering" detection sets the initial floor; pressure tracks changes | >85% across 3 phones, 94.2% best | Barometer | Anchor idea: yes. Sensor: no. |
| [Vertical positioning, Sci. Rep. 2024](https://doi.org/10.1038/s41598-024-64824-9) | GPS detects entry through doors; barometer tracks floors | Entry >93%; floor change ~97% accuracy; elevator recognition 75% sensitivity | GPS, barometer, Wi-Fi/LTE | Anchor idea: yes. Rest: no. |
| [Wi-Fi + accel/baro, ISPRS 2016](https://doi.org/10.5194/isprsarchives-xli-b4-573-2016) | Initial floor from Wi-Fi KNN; changes from accel/baro | 99% floor ID, 97% change detection (4 floors) | Wi-Fi, accelerometer, barometer | No |
| [Zee, MobiCom 2012](https://doi.org/10.1145/2348543.2348580) ([PDF](https://www.cs.princeton.edu/courses/archive/spring17/cos598A/papers/zee.pdf)) | Particle filter on floor plan with step counting and compass. Initial location **unknown** (uniform over the floor) and stride length unknown. | Converged between steps 80 and 100; <1 m at end of walk, <2 m after back-propagation | Accelerometer, gyroscope, compass, floor plan | Yes for the tracking part. Zee assumed the floor was known. Across floors it separates candidates only where floor layouts differ (our inference). |
| [UnLoc, MobiSys 2012](https://doi.org/10.1145/2307636.2307655) | Dead reckoning reset at "landmarks" (an elevator's accelerometer pattern, Wi-Fi spots, magnetic anomalies) | Median 1.69 m | Accelerometer, Wi-Fi, magnetometer | Elevator landmark only |
| [Batphone / ABS, MobiSys 2011](https://doi.org/10.1145/1999995.2000011) | Ambient sound spectrum used as a room fingerprint | 69% over 33 rooms; 92% for adjacent pairs | Microphone, plus a survey | Technically yes (getUserMedia). Needs room-by-room survey data and a mic prompt. Browser audio processing effects **unverified**. |
| [RoomRecognize, IMWUT 2018](https://doi.org/10.1145/3264945) | Inaudible 2 ms chirp; CNN on the echo | 97.7–99.7% over 22–50 rooms; 89% in a crowded museum | Speaker and mic, plus a survey | Same caveats as Batphone. Whether browsers pass near-ultrasonic audio is **unverified**. |
| [MagIO, Micromachines 2018](https://doi.org/10.3390/mi9100534) / [co-training IO, SenSys 2014](https://doi.org/10.1145/2668332.2668347) | Indoor/outdoor detection | 83% (magnetic only); >90% ("lightweight sensors") | Magnetometer; light/cellular etc. | No (sensors not exposed). Only GPS accuracy is available, and its quality as an indoor/outdoor signal is **unverified**. |
| [GNSS/baro TC, IEEE GRSL 2024](https://doi.org/10.1109/lgrs.2024.3365610) | Phone GNSS + barometer in semi-indoor tests | Fused vertical mean error 2.43 m, an 89.18% improvement over the chipset NMEA fix. The NMEA vertical error is therefore ≈ 2.43 / 0.1082 ≈ **22 m** (derived). | GNSS, barometer | Shows browser `altitude` cannot resolve floors |

Surveys for wider coverage: [ACM CSUR 2024, floor identification](https://doi.org/10.1145/3678878);
[IEEE Access 2025, multi-floor localization](https://doi.org/10.1109/access.2025.3599785).

No paper found reports absolute floor identification from a cold start using only accelerometer,
gyroscope, compass and coarse GPS, without a barometer, radio or magnetic fingerprints, or user input.

## Production systems (first-party docs)

- **Google Maps indoor**: the help page tells users to "choose between levels and floors" in the
  bottom-left picker. It documents no automatic floor detection.
  ([Google Maps Help](https://support.google.com/maps/answer/2803784))
- **Apple**: Apple indoor positioning "works in any iOS app as well as websites viewed in Safari"
  and "returns floor level as an integer". It requires the property owner to upload IMDF floor plans
  and run an RF survey with Apple's Indoor Survey app. It uses 2.4 GHz Wi-Fi fingerprints plus
  device sensors.
  ([Apple Indoor Maps](https://register.apple.com/resources/indoor/program/indoor_maps)). The
  program is for owners of large properties, and claims are limited to the claimant's own buildings
  ([WWDC19 session 245](https://developer.apple.com/videos/play/wwdc2019/245/)). A personal
  project cannot enroll UCalgary buildings.
- **MazeMap**: the web blue dot needs an indoor positioning provider. With Cisco Spaces, "our web
  application depends on on-prem lipi server to get position updates": the Wi-Fi network locates
  the phone and an on-site proxy returns the position to the page.
  ([LIPI guide](https://mazemap.atlassian.net/wiki/spaces/MCSH/pages/2388721665/Cisco+Spaces+LIPI+Installation+Guide);
  [MazeMap positioning](https://www.mazemap.com/solutions/indoor-positioning))
- **Situm**: "In web browsers and kiosks we provide POI-to-POI. In mobile apps there's
  indoor/outdoor positioning". Automatic floor detection lives in the native SDKs, which use the
  barometer.
  ([Situm features](https://situm.com/docs/situm-platform-features/);
  [Situm positioning](https://situm.com/docs/mobile-sdks-positioning/);
  [Situm FAQ](https://situm.com/docs/faq/))
- Mapwize: no current first-party docs found; not covered.

## Recommendations

### (a) Outdoor to indoor, with calibrated tracking (ranked by evidence)

1. **Anchor on entry, at the entrance door's floor.** Do not assume "ground floor": the campus has
   terrain, so entrances can sit on different levels. Use the last good outdoor fix (small
   `accuracy`), then the nearest door node in the navigation graph that lies on the building
   footprint edge, and take that door's floor. Evidence: entry detection anchors floors in
   [Geo-spatial Inf. Sci. 2019](https://doi.org/10.1080/10095020.2019.1631573) and
   [Sci. Rep. 2024](https://doi.org/10.1038/s41598-024-64824-9). Both had a barometer after entry.
2. **Keep the page visible** with Screen Wake Lock. Hidden pages get no motion or geolocation
   events (spec, above).
3. **Elevator rides from DeviceMotion.** Look for an acceleration bump followed by an opposite bump
   in the vertical component, rotated into the earth frame using orientation. Estimate floors
   travelled from ride duration and our storey heights. Accept a ride only when the position
   estimate is at an elevator node, and snap to floors that elevator serves. Evidence: 97% and 94%
   detection ([Sensors 2021](https://doi.org/10.3390/s21134565)); duration-to-floors mapping in
   [FTrack](https://doi.org/10.1109/percom.2012.6199843).
4. **Stairs from steps plus the map.** Accelerometer-only up/down classification is weak (44–61%,
   [WISDM](https://www.cis.fordham.edu/wisdm/includes/files/sensorKDD-2010.pdf)). Accept a stair
   transition only inside a stairwell polygon or near a stair node. Infer direction from where the
   user leaves the stairwell: the walked path after exit must fit that floor's corridors. Count
   steps against the storey height. This is our design, not tested in a browser.
5. **Fuse in one filter** (particle filter or HMM/Viterbi over navigation-graph node × floor), so
   later evidence can correct earlier floor decisions
   ([Sensors 2021](https://doi.org/10.3390/s21134565) Viterbi with backtracking).
6. **Re-anchor whenever the user goes outdoors**: a good GPS fix returns, then they re-enter
   through a door.

Expected accuracy: unknown. Every published 85–99% figure used a barometer or Wi-Fi. Measure it
(see open questions).

### (b) Lost inside, cold start

Plainly: **no browser-only method has evidence for determining the absolute floor at a standstill
without infrastructure or user input.** Options, best first:

1. **Read `position.coords.floorLevel` on iOS** when it is non-null. It costs nothing and is
   absolute, but it is filled only in Apple-surveyed venues (WebKit source plus Apple docs above).
   Whether any UCalgary building is enrolled is **unverified**. Probably null.
2. **Narrow the candidates over time (recommended default).** Start with one estimate per floor of
   the building that horizontal GPS places the user in. Remove floors as evidence arrives:
   - the GPS position (with its error radius) falls outside that floor's footprint (mezzanines,
     partial floors);
   - the walked path does not fit that floor plan (Zee-style wall elimination). This only
     separates floors whose layouts differ;
   - after an elevator or stair transition, drop any floor that would put the user below the lowest
     or above the highest floor that elevator or stair serves. Example: going down 2 floors in a
     4-floor building leaves only the top 2 floors as possible starting floors;
   - the user exits outdoors, so they were on that door's floor (this resolves it completely);
   - the user walks into an adjacent building through an indoor link: they must be on a floor that
     has the link. This is our idea and **unverified**; it needs connection data in our graph.

   UI: highlight every remaining floor ("You're on 2 or 3") and never prompt. Accuracy: no
   published number; depends on campus layouts.
3. **Ask UCalgary (outside this project's control).** Either Apple Indoor Maps enrollment, which
   would make option 1 work in Safari, or network-side Wi-Fi location (the MazeMap + Cisco Spaces
   model, which works in any browser). Both need the building owner or IT.
4. **Not recommended**: GNSS altitude (~22 m vertical error, above); acoustic room fingerprints
   (survey of every room, mic prompt, 69–99% only in surveyed rooms); magnetic, Wi-Fi or BLE
   fingerprints (not exposed on iOS).

## Open questions to test on campus

1. iOS Safari: is `coords.floorLevel` present (`'floorLevel' in GeolocationCoordinates.prototype`)
   and ever non-null on campus? Does Apple Maps show indoor maps for any UCalgary building?
2. iOS Safari indoors: does `altitude` move by about 4 m per floor when walking stairs, which would
   suggest barometer help, or does it jump by tens of metres? Log `altitude` and `altitudeAccuracy`
   on 3+ floors.
3. Android Chrome indoors: confirm `altitudeAccuracy === null`, and check `altitude` noise.
4. Does horizontal `accuracy` reliably separate indoor from outdoor at campus doors? Is it a usable
   entry trigger on both platforms, and how many seconds does it lag?
5. Elevator detection from DeviceMotion at 60 Hz in a browser: test hit rate and floors-travelled
   error on 3 campus elevators, with the phone in hand and in a pocket.
6. Stair detection plus stairwell constraint: share of transitions caught; direction errors.
7. How many campus buildings have floors with distinguishable footprints or layouts? (This can be
   computed offline from `floorplans/`.) It bounds how often option (b)2 converges without a
   vertical event.
8. Battery and thermal cost of motion events + watchPosition + Wake Lock over 15 min.
9. Does iOS Safari keep delivering DeviceMotion after the permission prompt across page reloads,
   and for how long is the permission kept?

## Follow-up, 2026-12-10

Second pass on the open points above. Nothing found replaces the door anchor plus elevator and stair
counting. Sources checked 2026-12-10.

### Is browser `altitude` barometer-assisted?

- **iOS: unverified.** Apple's docs do not name the sources of `CLLocation.altitude`. Apple staff say
  altitude may come from "a CarPlay head unit or a Wi-Fi database" and that `verticalAccuracy > 0` is
  the only validity signal ([forum 847584](https://developer.apple.com/forums/thread/847584)), and that
  location-based altitude is "difficult indoors"
  ([forum 779192](https://developer.apple.com/forums/thread/779192)). One developer anecdote (2020)
  calls it "pure GPS", more than 5 m off ([forum 659367](https://developer.apple.com/forums/thread/659367)).
- WebKit asks for `kCLLocationAccuracyBest` under `enableHighAccuracy` and sets no distance filter
  ([CoreLocationGeolocationProvider.mm](https://github.com/WebKit/WebKit/blob/main/Source/WebCore/platform/cocoa/CoreLocationGeolocationProvider.mm)).
  Safari's indoor update rate on stairs: **unverified**.
- **Android:** Chrome uses the Google Play services fused location provider (FLP), `PRIORITY_HIGH_ACCURACY`
  at 500 ms under `enableHighAccuracy`
  ([LocationProviderGmsCore.java](https://chromium.googlesource.com/chromium/src/+/main/services/device/geolocation/android/java/src/org/chromium/device/geolocation/LocationProviderGmsCore.java)).
  Google says Location Accuracy uses the barometer for "elevation or floor level"
  ([Android Help](https://support.google.com/android/answer/15157297)); whether FLP `getAltitude()` is
  that output is **unverified**. Chrome's adapter passes no vertical accuracy and no extras, so no FLP
  floor label can reach the page. `AltitudeConverter` only converts WGS84 to mean sea level.
- **Measured (NIST, WCNC 2019,
  [paper](https://www.nist.gov/document/indoor-localization-accuracy-major-smartphone-location-apps)),
  indoors in multi-storey buildings, native APIs, 2018-era phones:**

  | | Availability | Median vertical error (two buildings) | 95th percentile |
  | --- | --- | --- | --- |
  | iOS Core Location (iPhone 8, iOS 11.4.1) | 100% | 4.69 m, 1.68 m | 9.63 m, 4.97 m |
  | Android FLP (Pixel XL, Android 9) | 92.6%, 61.2% | 0.45 m, 1.49 m | 20.66 m, 27.30 m |

  iOS is steadier ("lower error variance than FLP") but about a storey off in absolute terms. Android
  has a good median, a heavy tail and gaps. The paper did not analyse relative changes.
- One 2024 report of a PWA getting no altitude at all in Android Chrome on a Pixel 6 and a Galaxy A33
  ([public-geolocation](https://lists.w3.org/Archives/Public/public-geolocation/2024Jan/0016.html)).
- No report found of anyone using browser altitude changes for floors or stairs.

Conclusion: absolute `altitude` stays ruled out. Altitude *changes* are untested, not ruled out;
this needs the on-device test below.

### Platform changes 2025–2026

- The W3C Devices and Sensors WG charter for 2026-10-01 to 2028-09-30 has no barometer, pressure or
  altimeter deliverable ([charter](https://www.w3.org/groups/wg/das/charters/active/)). Chromium
  `SensorType` still has no pressure type. No Chromium intent found by search (chromestatus not queried
  directly: **unverified**).
- No no-install native route reaches the barometer:
  - iOS App Clips: Core Motion gives "no functionality at runtime"
    ([Apple](https://developer.apple.com/documentation/appclip/choosing-the-right-functionality-for-your-app-clip)).
  - Android Instant Apps: "Starting December 2025, Instant Apps cannot be published through Google
    Play" ([Android](https://developer.android.com/instant-apps)).
  - Capacitor has barometer plugins, but it is a native build that needs store distribution
    ([capawesome](https://capawesome.io/plugins/barometer/)).

### Stair direction without a barometer

- Hand-held is the hard case, and it is ours. Accelerometer + gyroscope, 2 s windows, stand / walk /
  up / down: phone in pocket 96–98% average class accuracy, phone in hand 81.8–84.1% (8 subjects, split
  not cross-subject; upstairs loses most)
  ([Ebner et al., Sensors 2020](https://pmc.ncbi.nlm.nih.gov/articles/PMC7698351/)).
- Cross-subject, body-worn, no hand position: F-measure 0.62–0.69 for stairs up and for stairs down
  ([RealWorld HAR, PerCom 2017](https://www.uni-mannheim.de/media/Einrichtungen/dws/Files_Research/Projects/sensor/publications/presentation/percom2017.pdf)).
- Our estimate from these (not a measured figure): about 0.6–0.8 F1 for hand-held, cross-subject up vs
  down. Usable as a prior, not as a decision.
- Model size is not the limit for in-browser inference
  ([TF.js WASM benchmarks](https://github.com/tensorflow/tfjs/blob/master/tfjs-backend-wasm/README.md)).
- Height on stairs: published accelerometer-only work counts step peaks, in effect steps × riser
  height, with 2.5–13% error of staircase height
  ([IEEE Sensors J. 2022](https://cris.haifa.ac.il/en/publications/height-difference-determination-using-smartphones-based-accelerom/),
  abstract only; hand-held breakdown **unverified**). Integrating acceleration while walking is not
  workable hand-held: gravity leaks into the integral
  ([Solin et al. 2017](https://arxiv.org/abs/1703.00154), which uses a barometer for the vertical axis).

### UCalgary

- Apple's indoor maps list for Canada names airports and unnamed malls, no Calgary entry and no
  universities ([Apple feature availability](https://www.apple.com/ios/feature-availability/)). Expect
  `floorLevel` to be null on campus (**unverified** on a device).
- UCalgary's own interactive map is a 2D ArcGIS web app with a plain locate button and no indoor
  positioning. No evidence of MazeMap, Mappedin or ArcGIS Indoors on campus.

### URL anchors (QR or NFC)

- Printed QR codes that open the map at a known spot are documented vendor practice: ArcGIS Indoors
  puts them at "building entrances, kiosks, websites, signs"
  ([Esri](https://doc.esri.com/en/arcgis-indoors/latest/mobile/launch-indoors-app-clip.html)); Mappedin
  has a "Start From Here" QR
  ([Mappedin, March 2026](https://www.mappedin.com/resources/blog/march-2026-product-updates/)).
- The phone's own camera app scans them, so the page needs no camera access and it works on both
  platforms. Web NFC is Android Chrome only
  ([Chrome docs](https://developer.chrome.com/docs/capabilities/nfc)); a plain NFC URL tag opening the
  site on both platforms is expected but **unverified**.
- Putting stickers on campus needs the university's permission.

### What changes in the recommendations

1. Keep (a) as built. Count stair height as steps × riser height from the model, never by integration.
2. Stair direction from a classifier is a weak prior at best. Let the graph decide where it can (top or
   bottom floor, which landing the user leaves by).
3. Altitude changes are the one cheap untested cue. Test before building anything:
   - Walk 3+ floors by stairs with 30 s on each landing, then by elevator, on iOS Safari and Android
     Chrome, with the `?dev` recorder on and a note of the true floor at each landing.
   - Use the cue only if at least 90% of floor changes show within 1.5 m of the true storey height and
     the standing-still spread stays under 1 m (our suggested bar).
4. A link that carries building, floor and spot would let a QR code fix a lost user's floor outright.
   It is the only cold-start option found that needs neither the building owner's network nor a sensor
   the web lacks. The app-side link costs little; the stickers need permission.
