import assert from "node:assert/strict";
import { test } from "node:test";
import { binWriter, buffers, once, parseBin, type Part } from "./bin.ts";

test("pack -> parse round-trips the header and buffers", () => {
  const w = binWriter();
  const a = w.add("block", "block", Int16Array.of(1, -2, 3), [0, 1, 2], [1, 1, 1], [0, 0.5, 2]);
  const b = w.add("wall", "wall", Int16Array.of(32767, -32767, 0, 4, 5, 6), [0, 0, 0], [2, 2, 2]);
  const bytes = w.pack({ ground: [a, b], tag: "é" });
  const buf = bytes.buffer as ArrayBuffer;
  const { head, body } = parseBin<{ ground: Part[]; tag: string }>(buf);

  // u32 LE header length, header padded with spaces to 4 bytes, int16 buffers, then uint8 colours
  assert.equal(body % 4, 0);
  assert.equal(head.tag, "é");
  assert.deepEqual(head.ground, [
    { name: "block", mat: "block", len: 3, pos: 0, col: 18, o: [0, 1, 2], s: [1, 1, 1] },
    { name: "wall", mat: "wall", len: 6, pos: 6, o: [0, 0, 0], s: [2, 2, 2] },
  ]);
  assert.equal(bytes.length, body + 21);
  const [p, q] = head.ground;
  assert.deepEqual([...new Int16Array(buf, body + p.pos, p.len)], [1, -2, 3]);
  assert.deepEqual([...new Int16Array(buf, body + q.pos, q.len)], [32767, -32767, 0, 4, 5, 6]);
  assert.deepEqual([...new Uint8Array(buf, body + p.col!, p.len)], [0, 128, 255]); // linear 0..1 -> 0..255, clamped
});

test("fill parts are indexed and decode back to the same triangles", () => {
  // two triangles sharing an edge, int16 extremes so the deltas wrap; the shared corner (0,0,0) has two colours
  const q = [32767, 0, 0, -32767, 0, 0, 0, 0, 0, -32767, 0, 0, 0, 0, 0, 0, 5, 32767];
  const col = [1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 0];
  /** `n` copies of vertex-distinct padding force a uint32 index. */
  for (const n of [0, 70000]) {
    const pad = Array.from({ length: n * 3 }, (_, i) => (i % 3 === 0 ? i / 3 - 32767 : i % 3 === 1 ? Math.floor(i / 3 / 60000) + 9 : 1));
    const pos = Int16Array.from([...q, ...pad]), rgb = [...col, ...pad.map(() => 0)];
    const w = binWriter();
    const part = w.add("fill", "fill", pos, [0, 0, 0], [1, 1, 1], rgb);
    const buf = w.pack({ part }).buffer as ArrayBuffer;
    const { head, body } = parseBin<{ part: Part }>(buf);
    const d = buffers(buf, body, head.part);
    assert.equal(d.pos.length / 3, 5 + n);
    assert.deepEqual([...d.index!].flatMap((i) => [...d.pos.subarray(3 * i, 3 * i + 3)]), [...pos]);
    assert.deepEqual([...d.index!].flatMap((i) => [...d.col!.subarray(3 * i, 3 * i + 3)]), rgb.map((v) => v * 255));
  }
});

test("a file is fetched once for all who ask; a failed fetch is tried again", async (t) => {
  const answers = [new Response("{}", { status: 503 }), new Response('{"a":1}')];
  const net = t.mock.method(globalThis, "fetch", async () => answers.shift()!);
  const load = once<{ a: number }>("/a.json");
  await assert.rejects(load(), /a\.json: 503/);
  assert.deepEqual(await Promise.all([load(), load()]), [{ a: 1 }, { a: 1 }]);
  assert.equal(net.mock.callCount(), 2);
});
