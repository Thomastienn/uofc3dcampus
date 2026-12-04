import { test } from "node:test";
import assert from "node:assert/strict";
import { line } from "./devLog.ts";

test("line drops %c styling and its CSS arguments", () => {
  assert.equal(line(["%cHi%c there", "font-weight:bold", "color:red", 3]), "Hi there 3");
});

test("line shows errors by message and objects as JSON", () => {
  assert.equal(line(["no buses", new TypeError("x is undefined")]), "no buses TypeError: x is undefined");
  assert.equal(line([{ a: 1 }, undefined]), '{"a":1} undefined');
});
