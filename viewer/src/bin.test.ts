import assert from "node:assert/strict";
import { test } from "node:test";
import { binWriter, parseBin, type Part } from "./bin.ts";

test("pack -> parse round-trips the header and buffers", () => {
  const w = binWriter();
  const a = w.add("fill", "fill", Int16Array.of(1, -2, 3), [0, 1, 2], [1, 1, 1], [0, 0.5, 2]);
  const b = w.add("wall", "wall", Int16Array.of(32767, -32767, 0, 4, 5, 6), [0, 0, 0], [2, 2, 2]);
  const bytes = w.pack({ ground: [a, b], tag: "é" });
  const buf = bytes.buffer as ArrayBuffer;
  const { head, body } = parseBin<{ ground: Part[]; tag: string }>(buf);

  // u32 LE header length, header padded with spaces to 4 bytes, int16 buffers, then uint8 colours
  assert.equal(body % 4, 0);
  assert.equal(head.tag, "é");
  assert.deepEqual(head.ground, [
    { name: "fill", mat: "fill", len: 3, pos: 0, col: 18, o: [0, 1, 2], s: [1, 1, 1] },
    { name: "wall", mat: "wall", len: 6, pos: 6, o: [0, 0, 0], s: [2, 2, 2] },
  ]);
  assert.equal(bytes.length, body + 21);
  const [p, q] = head.ground;
  assert.deepEqual([...new Int16Array(buf, body + p.pos, p.len)], [1, -2, 3]);
  assert.deepEqual([...new Int16Array(buf, body + q.pos, q.len)], [32767, -32767, 0, 4, 5, 6]);
  assert.deepEqual([...new Uint8Array(buf, body + p.col!, p.len)], [0, 128, 255]); // linear 0..1 -> 0..255, clamped
});
