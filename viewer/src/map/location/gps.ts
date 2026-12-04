// GPS "you are here": watches the browser's position and keeps the latest fix in world metres.
// No three.js: here.ts draws the marker; floor detection and routes from your location read position() / onPosition().
import { latLonToWorld, worldToLatLon } from "../../campus/model.ts";

/** A position fix: raw browser values plus world [x east, z south] metres. altitude and altitudeAccuracy are often null. */
export interface Position {
  lat: number;
  lon: number;
  x: number;
  z: number;
  /** Horizontal radius, metres (95% confidence by the spec, often less in practice). */
  accuracy: number;
  altitude: number | null;
  altitudeAccuracy: number | null;
  /** iOS Safari only (non-standard): Apple's indoor floor, 0 = ground, in Apple-surveyed venues; else null. */
  floorLevel: number | null;
  timestamp: number;
}

type Coords = Pick<GeolocationCoordinates, "latitude" | "longitude" | "accuracy" | "altitude" | "altitudeAccuracy"> & { floorLevel?: number | null };

export function toPosition(c: Coords, timestamp: number): Position {
  const [x, z] = latLonToWorld(c.latitude, c.longitude);
  return { lat: c.latitude, lon: c.longitude, x, z, accuracy: c.accuracy, altitude: c.altitude, altitudeAccuracy: c.altitudeAccuracy, floorLevel: c.floorLevel ?? null, timestamp };
}

/** World box [x0, z0, x1, z1]. */
export type Box = [number, number, number, number];
/** Main campus: the box around its building centres plus margin metres. */
export function campusBox(centers: [number, number][], margin = 300): Box {
  const xs = centers.map((c) => c[0]), zs = centers.map((c) => c[1]);
  return [Math.min(...xs) - margin, Math.min(...zs) - margin, Math.max(...xs) + margin, Math.max(...zs) + margin];
}
export const inBox = (b: Box, x: number, z: number) => x >= b[0] && x <= b[2] && z >= b[1] && z <= b[3];

/** Plain message for a GeolocationPositionError code. */
export const gpsError = (code: number) =>
  code === 1 ? "Location is blocked. Allow it in your browser settings." : code === 3 ? "Finding your location took too long." : "Your location is not available.";

let last: Position | null = null;
const subs = new Set<(p: Position) => void>();
/** Latest fix, or null before the first one. */
export const position = () => last;
/** Called on every new fix; returns the unsubscribe. */
export const onPosition = (f: (p: Position) => void) => (subs.add(f), () => void subs.delete(f));

let watchId: number | null = null;
/** ?dev: a fix was faked; real fixes are dropped from then on, so they cannot pull the dot back. */
let faked = false;
/** Start watching (call from a tap, so the permission prompt has a gesture); no-op while already watching. */
export function watchGps(onError: (msg: string) => void) {
  if (watchId !== null) return;
  if (!isSecureContext) return onError("Location needs a secure (https) page.");
  if (!("geolocation" in navigator)) return onError("This browser cannot share your location.");
  watchId = navigator.geolocation.watchPosition(
    (p) => {
      if (faked) return;
      last = toPosition(p.coords, p.timestamp);
      for (const f of subs) f(last);
    },
    (e) => {
      // denied ends the watch for good; a later tap asks again
      if (e.code === 1 && watchId !== null) (navigator.geolocation.clearWatch(watchId), (watchId = null));
      onError(gpsError(e.code));
    },
    { enableHighAccuracy: true },
  );
}
export const watching = () => watchId !== null || faked;

/** ?dev: a made-up fix at world x, z, as if the browser had sent it; floorLevel as iOS would give it (floorTrack.ts levelOf). */
export function fakeFix(x: number, z: number, floorLevel: number | null = null, accuracy = 5) {
  faked = true;
  const [latitude, longitude] = worldToLatLon(x, z);
  last = toPosition({ latitude, longitude, accuracy, altitude: null, altitudeAccuracy: null, floorLevel }, Date.now());
  for (const f of subs) f(last);
}
