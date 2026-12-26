import assert from "node:assert/strict";
import { test } from "node:test";
import "../dev/nodeImports.ts";
import type { File } from "./unpack.ts";

/** A worker that says what the test has it say. */
class Fake {
  static all: Fake[] = [];
  asked: File[] = [];
  ended = false;
  onmessage!: (e: object) => void;
  onerror!: (e: object) => void;
  constructor() { Fake.all.push(this); }
  postMessage(files: File[]) { this.asked.push(...files); }
  terminate() { this.ended = true; }
}
const gives = (file: File) => ({ data: { file, got: `${file}'s` } }), soon = () => new Promise((r) => setTimeout(r));

const page = new Fake();
Object.assign(globalThis, { Worker: Fake, first: { worker: page, files: ["terrain", "ground", "plain"], heard: [gives("terrain")] } });
const { unpacked } = await import("./unpacked.ts");

test("what index.html asked for is taken from its worker, said before the app's code was in or after, and then that ends", async () => {
  assert.equal(await unpacked("terrain"), "terrain's");
  const ground = unpacked("ground");
  page.onmessage(gives("ground"));
  assert.equal(await ground, "ground's");
  page.onmessage(gives("plain"));
  await soon();
  assert.equal(page.ended, false, "the plain city is in, and not taken yet");
  assert.equal(await unpacked("plain"), "plain's");
  await soon();
  assert.deepEqual([page.ended, page.asked, Fake.all.length], [true, [], 1], "nothing was asked for twice");
});

test("a file asked for after that starts a worker, once what it comes after has settled, failed or not", async () => {
  let fail!: () => void;
  const paint = unpacked("paint", new Promise((_, no) => (fail = () => no(new Error()))));
  await soon();
  assert.equal(Fake.all.length, 1);
  fail();
  await soon();
  const own = Fake.all[1];
  assert.deepEqual(own.asked, ["paint"]);
  own.onmessage(gives("paint"));
  assert.equal(await paint, "paint's");
  await soon();
  assert.equal(own.ended, true);
});

test("what a broken worker still owed is asked of another; when that breaks too that is given up, and the next to ask gets a new one", async () => {
  let now!: () => void;
  const all = Promise.allSettled([unpacked("stops"), unpacked("upright"), unpacked("ground_far")]), broken = Fake.all.at(-1)!;
  const held = unpacked("paint", new Promise<void>((done) => (now = done)));
  broken.onmessage({ data: { file: "stops", error: "404" } });
  broken.onerror({ message: "" });
  const other = Fake.all.at(-1)!, late = unpacked("mouths").catch((e) => e.message);
  assert.deepEqual([broken.ended, other !== broken, other.asked], [true, true, ["upright", "ground_far", "mouths"]]);
  other.onmessage(gives("upright"));
  other.onerror({ message: "" });
  const third = Fake.all.at(-1)!;
  assert.deepEqual(third.asked, ["ground_far", "mouths"], "it had answered since: another is tried");
  third.onerror({ message: "" });
  assert.deepEqual((await all).map((r) => (r.status === "fulfilled" ? r.value : r.reason.message)), ["404", "upright's", "the worker did not start"]);
  assert.equal(await late, "the worker did not start");
  now();
  await soon();
  const next = Fake.all.at(-1)!;
  assert.deepEqual([next !== third, next.asked], [true, ["paint"]], "held back till now, it was neither asked for early nor given up");
  next.onmessage(gives("paint"));
  assert.equal(await held, "paint's");
});
