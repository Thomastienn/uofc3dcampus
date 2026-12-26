import assert from "node:assert/strict";
import { test } from "node:test";
import { Apart } from "./Apart.ts";

test("a part once wanted stays drawn, one that failed goes, and is tried again when it is wanted anew", () => {
  const part = new Apart({ when: null, children: "part" });
  /** As React does it before each drawing. */
  const drawn = (when: unknown) => {
    Object.assign(part.state, Apart.getDerivedStateFromProps({ when, children: "part" }, part.state));
    return part.render() !== null;
  };
  assert.deepEqual([null, "AB", null].map(drawn), [false, true, true], "a dialog closes in its own time");
  Object.assign(part.state, Apart.getDerivedStateFromError());
  assert.deepEqual(["AB", null, "AB"].map(drawn), [false, false, true]);
});
