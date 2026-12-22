import assert from "node:assert/strict";
import { test } from "node:test";
import { bendSpeed, driver, HARD } from "./driver.ts";

test("drivers' traits stay in range, the same car always gets the same driver, and they go together", () => {
  const ds = Array.from({ length: 500 }, (_, i) => driver(i / 500 + 0.0007));
  const within = (k: "T" | "s0" | "a" | "b" | "v0" | "react" | "lat", lo: number, hi: number) => // to rounding
    assert.ok(ds.every((d) => d[k] >= lo - 1e-9 && d[k] <= hi + 1e-9), k);
  within("T", 0.9, 2), within("s0", 1.5, 3), within("a", 1.2, 2.8), within("b", 1.5, 3.5);
  within("v0", 0.9, 1.12), within("react", 0.4, 1.2), within("lat", 2.2, 3.6);
  assert.ok(ds.every((d) => d.amber >= 1.3 * d.b - 1e-9 && d.amber <= HARD + 1e-9));
  assert.deepEqual(driver(0.25), driver(0.25));
  // bold drivers (short gaps) pull away harder and react sooner than calm ones, though not all alike
  const bold = ds.filter((d) => d.T < 1.2), calm = ds.filter((d) => d.T > 1.7), mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length;
  assert.ok(bold.length > 20 && calm.length > 20);
  assert.ok(mean(bold.map((d) => d.a)) > mean(calm.map((d) => d.a)) + 0.5 && mean(bold.map((d) => d.react)) < mean(calm.map((d) => d.react)) - 0.2);
  assert.ok(new Set(bold.map((d) => d.a.toFixed(2))).size > 10);
});

test("a tight bend is taken slower than a gentle one", () => {
  const d = driver(0.5);
  assert.ok(bendSpeed(d, 12) < bendSpeed(d, 40) && bendSpeed(d, 12) < 6.6);
});
