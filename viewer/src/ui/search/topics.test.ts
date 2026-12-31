import assert from "node:assert/strict";
import { test } from "node:test";
import { MORE, TOPICS } from "./topics.ts";

test("no two topics share an icon, so each is told by its picture", () => {
  const icons = [...TOPICS, ...MORE.flatMap(([, ts]) => ts)].map((t) => t.icon);
  assert.equal(new Set(icons).size, icons.length);
});
