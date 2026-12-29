// GPS "you are here": watches the browser's position and keeps the latest fix in world metres.
// No three.js: here.ts draws the marker. Floor tracking reads the raw fix, position() / onPosition(); the marker, routes
// and distances read located() / onLocated(), which after an "I'm here" or a walk in is the pinned or dead-reckoned spot (floorWatch.ts) instead.
import { latLonToWorld, worldToLatLon } from "../../campus/model.ts";
import { sensor } from "./sensors.ts";

/** A position fix: raw browser values plus world [x east, z south] metres. altitude and altitudeAccuracy are often null. */
export interface Position {
  lat: number;
  lon: number;
  x: number;
  z: number;
  /** Horizontal radius, metres, at 68% confidence (W3C Geolocation since November 2026; Android has always reported it
   *  so): the user is outside it about one time in three, and about twice the radius holds 95%. */
  accuracy: number;
  altitude: number | null;
  altitudeAccuracy: number | null;
  /** iOS Safari only (non-standard): Apple's indoor floor, 0 = ground, in Apple-surveyed venues; else null. */
  floorLevel: number | null;
  /** Ground speed m/s and course over ground (degrees clockwise from true north), from the fix itself; often null. */
  speed: number | null;
  heading: number | null;
  timestamp: number;
  /** Not a fix: dead-reckoned from steps on the nav graph (reckon.ts), or an "I'm here" pin (floorWatch.ts); accuracy is then its own error estimate. */
  reckoned?: true;
}

type Coords = Pick<GeolocationCoordinates, "latitude" | "longitude" | "accuracy" | "altitude" | "altitudeAccuracy"> &
  { floorLevel?: number | null; speed?: number | null; heading?: number | null };

export function toPosition(c: Coords, timestamp: number): Position {
  const [x, z] = latLonToWorld(c.latitude, c.longitude);
  return { lat: c.latitude, lon: c.longitude, x, z, accuracy: c.accuracy, altitude: c.altitude, altitudeAccuracy: c.altitudeAccuracy, floorLevel: c.floorLevel ?? null, speed: c.speed ?? null, heading: c.heading ?? null, timestamp };
}

/** World box [x0, z0, x1, z1]. */
export type Box = [number, number, number, number];
/** Main campus: the box around its building centres plus margin metres. */
export function campusBox(centers: [number, number][], margin = 300): Box {
  const xs = centers.map((c) => c[0]), zs = centers.map((c) => c[1]);
  return [Math.min(...xs) - margin, Math.min(...zs) - margin, Math.max(...xs) + margin, Math.max(...zs) + margin];
}
export const inBox = (b: Box, x: number, z: number) => x >= b[0] && x <= b[2] && z >= b[1] && z <= b[3];

/** What the user is told of a fix outside campus. */
export const OFF_CAMPUS = "You're not on campus.";
/** Plain message for a GeolocationPositionError code. */
export const gpsError = (code: number) =>
  code === 1 ? "Location is blocked. Allow it in your browser settings." : code === 3 ? "Finding your location took too long." : "Your location is not available.";

let last: Position | null = null;
const subs = new Set<(p: Position) => void>();
/** Latest fix, or null before the first one. */
export const position = () => last;
/** Called on every new fix; returns the unsubscribe. */
export const onPosition = (f: (p: Position) => void) => (subs.add(f), () => void subs.delete(f));

/** The dead-reckoned or "I'm here" spot that stands in for the fix (15-40 m off indoors); null: the fix is the best there is. */
let spot: Position | null = null;
const locSubs = new Set<(p: Position) => void>();
/** Where the user is, as well as the app knows: the dead-reckoned spot indoors, else the latest fix; null before either. */
export const located = () => spot ?? last;
/** Called when located() may have changed (every fix, every reckoned step); returns the unsubscribe. */
export const onLocated = (f: (p: Position) => void) => (locSubs.add(f), () => void locSubs.delete(f));
/** A new fix: raw listeners first (they may start or drop the reckoned spot), then where that leaves the user. */
function fixed(p: Position) {
  last = p;
  for (const f of subs) f(p);
  for (const f of locSubs) f(located()!);
}
/** Set the dead-reckoned spot (world metres and its error radius), or drop it (null): back to the fix. */
export function reckoned(at: { x: number; z: number; accuracy: number } | null) {
  const [lat, lon] = at ? worldToLatLon(at.x, at.z) : [0, 0];
  spot = at && { lat, lon, x: at.x, z: at.z, accuracy: at.accuracy, altitude: null, altitudeAccuracy: null, floorLevel: null, speed: null, heading: null, timestamp: Date.now(), reckoned: true };
  const p = located();
  if (p) for (const f of locSubs) f(p);
}

/** Told why there is no fix. */
let fail = (_msg: string) => {};
const gps = sensor(() => {
  const id = navigator.geolocation.watchPosition(
    (p) => {
      if (!faked) fixed(toPosition(p.coords, p.timestamp));
    },
    (e) => {
      if (e.code === 1) gps.stop(); // denied ends the watch for good; a later tap asks again
      fail(gpsError(e.code));
    },
    { enableHighAccuracy: true },
  );
  return () => navigator.geolocation.clearWatch(id);
});
/** ?dev: a fix was faked; real fixes are dropped from then on, so they cannot pull the dot back. */
let faked = false;
/** Start watching (call from a tap, so the permission prompt has a gesture); no-op while already watching. */
export function watchGps(onError: (msg: string) => void) {
  if (gps.started()) return;
  if (!isSecureContext) return onError("Location needs a secure (https) page.");
  if (!("geolocation" in navigator)) return onError("This browser cannot share your location.");
  fail = onError;
  gps.start();
}
export const watching = () => gps.started() || faked;
/** Location is turned off: where the user was is no longer known. */
export const forget = () => ((last = spot = null), (faked = false));

/** ?dev: a made-up fix at world x, z, as if the browser had sent it; floorLevel as iOS would give it (floorTrack.ts levelOf). */
export function fakeFix(x: number, z: number, floorLevel: number | null = null, accuracy = 5) {
  faked = true;
  const [latitude, longitude] = worldToLatLon(x, z);
  fixed(toPosition({ latitude, longitude, accuracy, altitude: null, altitudeAccuracy: null, floorLevel }, Date.now()));
}
