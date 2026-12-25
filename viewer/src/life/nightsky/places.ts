// Where the moon and the planets are over campus, and how the star sky is turned, at a date: published low-precision formulas,
// good to about half a degree, the width of the moon. No scene: three.js for its vectors only.
import { Matrix4, Vector3 } from "three";
import { LAT, LON } from "../clock.ts";

const RAD = Math.PI / 180;
const sin = (deg: number) => Math.sin(deg * RAD), cos = (deg: number) => Math.cos(deg * RAD);
/** Days, and Julian centuries, since J2000. shortcut: universal for dynamical time, a minute apart; the moon moves 0.01 degree in it. */
const days = (d: Date) => d.getTime() / 864e5 + 2440587.5 - 2451545, centuries = (d: Date) => days(d) / 36525;
const TILT = 23.439; // the ecliptic's, degrees
/** The slow turn of the equinox along the ecliptic, degrees a century. */
const PRECESSION = 1.397;
const ecliptic = (lon: number, lat: number) => new Vector3(cos(lat) * cos(lon), cos(lat) * sin(lon), sin(lat));

/** Hour axes (x to the south meridian on the equator, y east, z the pole) to the scene's (x east, y up, z south). */
const LEVEL = new Matrix4().makeBasis(new Vector3(0, cos(LAT), sin(LAT)), new Vector3(1, 0, 0), new Vector3(0, sin(LAT), -cos(LAT)));
/** Sidereal time on campus, degrees (Meeus, Astronomical Algorithms, 12.4). */
const sidereal = (d: Date) => (280.46061837 + 360.98564736629 * days(d) + LON) % 360;
/** Ecliptic axes of the date to the scene's. */
const fromEcliptic = (d: Date) => LEVEL.clone().multiply(new Matrix4().makeRotationZ(-sidereal(d) * RAD)).multiply(new Matrix4().makeRotationX(TILT * RAD));

/** Turns a catalogue place (J2000 equator: x to right ascension 0, z to the pole) to its direction in the scene. */
export const starTurn = (d: Date) => fromEcliptic(d)
  .multiply(new Matrix4().makeRotationZ(PRECESSION * centuries(d) * RAD)).multiply(new Matrix4().makeRotationX(-TILT * RAD));

/** Right ascension and declination, degrees, as a unit vector. */
export const equatorial = ecliptic;

export interface Moon {
  /** Unit vector to it, in the scene. */
  at: Vector3;
  /** Unit vector to the sun as the moon has it: its lit side. */
  sun: Vector3;
  /** Share of its face lit, 0..1. */
  lit: number;
}

/** The moon (The Astronomical Almanac's low-precision formulas, page D22), as seen from campus, not the Earth's middle. */
export function moonAt(d: Date): Moon {
  const T = centuries(d), turn = fromEcliptic(d);
  const lon = 218.32 + 481267.881 * T + 6.29 * sin(135 + 477198.87 * T) - 1.27 * sin(259.3 - 413335.36 * T) + 0.66 * sin(235.7 + 890534.22 * T)
    + 0.21 * sin(269.9 + 954397.74 * T) - 0.19 * sin(357.5 + 35999.05 * T) - 0.11 * sin(186.5 + 966404.03 * T);
  const lat = 5.13 * sin(93.3 + 483202.02 * T) + 0.28 * sin(228.2 + 960400.89 * T) - 0.28 * sin(318.3 + 6003.15 * T) - 0.17 * sin(217.6 - 407332.21 * T);
  const parallax = 0.9508 + 0.0518 * cos(135 + 477198.87 * T) + 0.0095 * cos(259.3 - 413335.36 * T) + 0.0078 * cos(235.7 + 890534.22 * T) + 0.0028 * cos(269.9 + 954397.74 * T);
  const g = 357.528 + 35999.05 * T, sunLon = 280.46 + 36000.77 * T + 1.915 * sin(g) + 0.02 * sin(2 * g); // Almanac, page C5
  const at = ecliptic(lon, lat), sun = ecliptic(sunLon, 0);
  return {
    lit: (1 - at.dot(sun)) / 2, sun: sun.applyMatrix4(turn),
    // the walker stands one Earth radius above its middle, which moves the moon by up to a degree
    at: at.applyMatrix4(turn).divideScalar(sin(parallax)).sub(new Vector3(0, 1, 0)).normalize(),
  };
}

/** Orbits at J2000 (Standish, "Keplerian elements for approximate positions of the major planets", ssd.jpl.nasa.gov/planets/approx_pos.html,
 *  table 1): axis (au), eccentricity, then degrees: inclination, mean longitude, its change a century, perihelion, node. The other
 *  elements' changes stay under 0.2 degrees to 2050 and are left out. */
type Orbit = [a: number, e: number, i: number, l: number, perCentury: number, peri: number, node: number];
const EARTH: Orbit = [1.00000261, 0.01671123, 0, 100.46457166, 35999.37244981, 102.93768193, 0];
/** With the brightness from distance and phase angle i, degrees (Meeus, chapter 41; Saturn without its rings), and the colour (B-V). */
const PLANETS: { name: string; orbit: Orbit; mag: (i: number) => number; bv: number }[] = [
  { name: "Mercury", orbit: [0.38709927, 0.20563593, 7.00497902, 252.2503235, 149472.67411175, 77.45779628, 48.33076593], mag: (i) => -0.42 + 0.038 * i - 0.000273 * i * i + 0.000002 * i ** 3, bv: 0.9 },
  { name: "Venus", orbit: [0.72333566, 0.00677672, 3.39467605, 181.9790995, 58517.81538729, 131.60246718, 76.67984255], mag: (i) => -4.4 + 0.0009 * i + 0.000239 * i * i - 0.00000065 * i ** 3, bv: 0.8 },
  { name: "Mars", orbit: [1.52371034, 0.0933941, 1.84969142, -4.55343205, 19140.30268499, -23.94362959, 49.55953891], mag: (i) => -1.52 + 0.016 * i, bv: 1.4 },
  { name: "Jupiter", orbit: [5.202887, 0.04838624, 1.30439695, 34.39644051, 3034.74612775, 14.72847983, 100.47390909], mag: (i) => -9.4 + 0.005 * i, bv: 0.8 },
  { name: "Saturn", orbit: [9.53667594, 0.05386179, 2.48599187, 49.95424423, 1222.49362201, 92.59887831, 113.66242448], mag: () => -8.88, bv: 1 },
];
export const PLANET_COUNT = PLANETS.length;

/** From the sun, au, on the J2000 ecliptic. */
function orbiting([a, e, i, l, perCentury, peri, node]: Orbit, T: number) {
  const M = (l + perCentury * T - peri) * RAD;
  let E = M;
  for (let k = 0; k < 8; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E)); // Kepler's equation
  return new Vector3(a * (Math.cos(E) - e), a * Math.sqrt(1 - e * e) * Math.sin(E), 0)
    .applyMatrix4(new Matrix4().makeRotationZ((peri - node) * RAD))
    .applyMatrix4(new Matrix4().makeRotationX(i * RAD))
    .applyMatrix4(new Matrix4().makeRotationZ(node * RAD));
}

export interface Planet { name: string; /** Unit vector on the J2000 equator, as the stars': starTurn turns it to the scene. */ at: Vector3; mag: number; bv: number }

/** The five planets the eye sees. */
export function planetsAt(d: Date): Planet[] {
  const T = centuries(d), earth = orbiting(EARTH, T), equator = new Matrix4().makeRotationX(TILT * RAD);
  return PLANETS.map(({ name, orbit, mag, bv }) => {
    const p = orbiting(orbit, T), at = p.clone().sub(earth), i = p.angleTo(at) / RAD;
    return { name, bv, mag: mag(i) + 5 * Math.log10(p.length() * at.length()), at: at.normalize().applyMatrix4(equator) };
  });
}
