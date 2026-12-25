import assert from "node:assert/strict";
import { test } from "node:test";
import { Vector3 } from "three";
import { equatorial, moonAt, planetsAt, starTurn } from "./places.ts";

const RAD = Math.PI / 180;
/** Unit vector in the scene (x east, y up, z south) from azimuth and elevation. */
const seen = (az: number, el: number) => new Vector3(Math.sin(az * RAD) * Math.cos(el * RAD), Math.sin(el * RAD), -Math.cos(az * RAD) * Math.cos(el * RAD));
const off = (a: Vector3, b: Vector3) => a.angleTo(b) / RAD;

// JPL Horizons (ssd.jpl.nasa.gov/horizons, DE441, read 2026-12-23), from 114.13 W 51.078 N: apparent azimuth and elevation without
// air, share lit in %, astrometric right ascension and declination, magnitude.
const DATES = ["2026-12-24T07:00Z", "2027-01-07T07:00Z", "2027-06-19T07:00Z", "2036-11-03T06:00Z"].map((d) => new Date(d));

test("the moon stands where JPL has it, as lit", () => {
  const moon = [[153.281, 63.584, 99.829], [350.53, -65.407, 0.389], [168.52, 10.39, 99.791], [162.233, 44.561, 99.075]];
  moon.forEach(([az, el, lit], k) => {
    const m = moonAt(DATES[k]);
    assert.ok(off(m.at, seen(az, el)) < 0.5, `${k}: ${off(m.at, seen(az, el))}`);
    assert.ok(Math.abs(m.lit * 100 - lit) < 0.5, `${k}: ${m.lit}`);
  });
});

test("Meeus's worked moon: 1992 April 12, 0h, 67.9% lit (Astronomical Algorithms, examples 47.a and 48.a)", () => {
  const m = moonAt(new Date("1992-04-12T00:00Z"));
  assert.ok(Math.abs(m.lit - 0.6786) < 0.01, `${m.lit}`);
});

test("quarters fall when the U.S. Naval Observatory's moon phase table has them", () => {
  // aa.usno.navy.mil/data/MoonPhases, 2024: first quarter Jan 18 03:52, full Jan 25 17:54, last quarter Feb 2 23:18, new Feb 9 22:59
  const near = (at: string, lit: number) => assert.ok(Math.abs(moonAt(new Date(at)).lit - lit) < 0.02, at);
  near("2024-01-18T03:52Z", 0.5);
  near("2024-01-25T17:54Z", 1);
  near("2024-02-02T23:18Z", 0.5);
  near("2024-02-09T22:59Z", 0);
});

test("the planets stand where JPL has them, about as bright", () => {
  const jpl: Record<string, number[][]> = {
    Mercury: [[267.043, -24.51, -0.96], [291.674, -23.995, -1.19], [93.769, 20.287, 4.97], [225.56, -17.842, -0.8]],
    Venus: [[224.158, -13.413, -4.65], [238.097, -16.764, -4.5], [71.393, 21.709, -3.88], [188.194, -1.729, -3.97]],
    Mars: [[161.084, 11.251, 0], [162.857, 11.057, -0.26], [167.051, 6.498, 0.92], [205.557, -9.961, 1.68]],
    Jupiter: [[148.982, 13.548, -2.36], [148.209, 13.878, -2.45], [145.393, 14.813, -1.84], [84.621, 22.741, -2.65]],
    Saturn: [[8.065, 0.772, 0.71], [8.512, 1.027, 0.75], [24.336, 7.583, 0.64], [153.453, 12.318, 0.6]],
  };
  DATES.forEach((d, k) => planetsAt(d).forEach((p) => {
    const [ra, dec, mag] = jpl[p.name][k], o = off(p.at, equatorial(ra, dec));
    assert.ok(o < 0.35, `${p.name} ${k}: ${o}`);
    assert.ok(Math.abs(p.mag - mag) < 0.6 || mag > 3, `${p.name} ${k}: ${p.mag}`);
  }));
});

test("the stars turn as the planets JPL gives both ways", () => {
  // the same Horizons rows: a place on the equator and where it stood in the sky
  for (const [k, ra, dec, az, el] of [[0, 148.98196, 13.54805, 100.619, 25.623], [1, 8.51182, 1.0274, 269.678, 1.773], [3, 84.62141, 22.7408, 93.131, 32.309]])
    assert.ok(off(equatorial(ra, dec).applyMatrix4(starTurn(DATES[k])), seen(az, el)) < 0.05, `${k}`);
  // the pole star stays due north, at campus's latitude
  assert.ok(off(equatorial(37.95, 89.26).applyMatrix4(starTurn(DATES[0])), seen(0, 51.08)) < 1);
});
