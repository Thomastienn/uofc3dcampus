import assert from "node:assert/strict";
import { test } from "node:test";
import { MAP_KINDS } from "../../map/ground/osmGround.ts";
import { TONES } from "../../map/ground/paint/paint.ts";
import { PAVING, SURFACES } from "../../map/ground/outdoor.ts";
import { autumn, frozen, groundKind, isFruit, isLeaf, isLoose, isPaint, isSlab, isTar, isTurf, overTrim } from "./kinds.ts";

const bytes = (hex: number) => [(hex >> 16) / 255, ((hex >> 8) & 255) / 255, (hex & 255) / 255] as const;
const lin = (c: number) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);

const linHex = (hex: number) => bytes(hex).map(lin) as [number, number, number];

test("map fills: water, soft ground, plaza, paved", () => {
  const want = { water: "water", grass: "soft", wood: "soft", pitch: "soft", plaza: "plaza" } as Record<string, string>;
  for (const [k, { color }] of Object.entries(MAP_KINDS)) assert.equal(groundKind(linHex(color)), want[k] ?? "paved", k);
  for (const [k, color] of Object.entries(TONES)) assert.equal(groundKind(linHex(color)), "paved", `${k} paint`); // its blue is no water
  for (const color of Object.values(PAVING)) assert.equal(groundKind(linHex(color)), "plaza", color.toString(16));
  const soft = new Set([SURFACES.path!.grass, SURFACES.island!.grass, SURFACES.pitch!.artificial_turf]);
  for (const [k, fills] of Object.entries(SURFACES))
    for (const color of Object.values(fills)) assert.equal(groundKind(linHex(color)), k === "plaza" ? "plaza" : soft.has(color) ? "soft" : "paved", `${k} ${color.toString(16)}`);
  // lighting/land.ts LAND: a material colour, so linear in the shader
  assert.equal(groundKind(bytes(0xd9dfcc).map(lin) as [number, number, number]), "soft");
});

test("only paint is told as paint: the aerial goes over every other fill up close", () => {
  for (const [k, color] of Object.entries(TONES)) assert.ok(isPaint(linHex(color)), k);
  for (const color of [...Object.values(MAP_KINDS).map((m) => m.color), ...Object.values(PAVING), ...Object.values(SURFACES).flatMap((s) => Object.values(s))])
    assert.ok(!isPaint(linHex(color)), color.toString(16));
});

test("artificial turf is told from everything that grows", () => {
  assert.ok(isTurf(linHex(SURFACES.pitch!.artificial_turf)));
  for (const c of [MAP_KINDS.pitch.color, MAP_KINDS.grass.color, MAP_KINDS.wood.color, SURFACES.path!.grass, SURFACES.island!.grass]) assert.ok(!isTurf(linHex(c)), c.toString(16));
});

test("a paved fill is slabs, asphalt or loose stone up close, never two of them, and paint is none", () => {
  const is = (hex: number) => [isSlab, isTar, isLoose].map((f) => f(linHex(hex))).map(Number).join("");
  for (const c of [MAP_KINDS.path.color, MAP_KINDS.plaza.color, SURFACES.path!.paving_stones, SURFACES.plaza!.paving_stones, SURFACES.road!.concrete, ...Object.values(PAVING)]) assert.equal(is(c), "100", c.toString(16));
  for (const c of [MAP_KINDS.road.color, MAP_KINDS.parking.color, SURFACES.path!.asphalt]) assert.equal(is(c), "010", c.toString(16));
  for (const c of [SURFACES.path!.gravel, SURFACES.path!.dirt, SURFACES.road!.gravel, SURFACES.road!.packed, SURFACES.road!.dirt]) assert.equal(is(c), "001", c.toString(16));
  for (const c of [...Object.values(TONES), MAP_KINDS.track.color, MAP_KINDS.grass.color, MAP_KINDS.water.color]) assert.equal(is(c), "000", c.toString(16));
});

// models/_trees: a part's vertex tint is its hex over the trim swatch's, cream unless a channel is over it, then white; what is
// drawn is that tint over the swatch's texel, and overTrim makes it for foliage.ts, which swaps the leaves and keeps the trunk
const CREAM = [222, 212, 192], WHITE = [236, 238, 238];
const drawn = (hex: number) => {
  const c = bytes(hex).map((v) => v * 255), sw = c.every((v, i) => v <= CREAM[i]) ? CREAM : WHITE;
  return overTrim(c.map((v, i) => lin(v / sw[i])) as [number, number, number]);
};
const BROADLEAF = [0x5d8a3c, 0x557f36, 0x7fa64c, 0x4a7339, 0x6c9845, 0x3e6331, 0x6a9a40, 0x3b6634, 0x5e2c3c, 0x4b7536, 0x5a8a3c, 0x567d3b, 0x8fb35a];
const CONIFER = [0x3f6a45, 0x7896a0, 0x4b6a3a, 0x4d6b55];
const BARK = [0x6d655b, 0x5f574e, 0x55504a, 0xdcdacb, 0xc4c3b4, 0x6a655d, 0x7b766b, 0xb8b6a2, 0x4d4238, 0x6b6052, 0x5a5148, 0x4c403b,
  0x574a40, 0x6e675c, 0x5a4c40, 0x5e5046, 0x6e5543, 0x6e5a48, 0x5c5248, 0x5d4c40, 0xc27a45, 0x9a948a, 0x8a8377];
const FRUIT = [0xb3302c, 0xe0662a];

test("tree parts: foliage, bark, fruit", () => {
  for (const h of [...BROADLEAF, ...CONIFER]) assert.ok(isLeaf(drawn(h)) && !isFruit(drawn(h)), h.toString(16));
  for (const h of BARK) assert.ok(!isLeaf(drawn(h)) && !isFruit(drawn(h)), h.toString(16));
  for (const h of FRUIT) assert.ok(!isLeaf(drawn(h)) && isFruit(drawn(h)), h.toString(16));
});

test("season curves", () => {
  assert.deepEqual(autumn(0), { gold: 0, drop: 0 });
  assert.deepEqual(autumn(1), { gold: 1, drop: 1 });
  assert.ok(autumn(0.4).gold > 0.5 && autumn(0.4).drop < 0.1); // golden before they fall
  assert.equal(frozen(0.5), 0);
  assert.equal(frozen(1), 1);
});
