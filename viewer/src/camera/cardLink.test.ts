import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { cardQuery, LISTS, readCard, type CardLink } from "./cardLink.ts";

test("a card's link opens the same card, whatever its name holds", () => {
  const links: CardLink[] = [
    { card: "course", id: "CPSC 331" }, { card: "award", id: "node/12" }, { card: "person", id: "profiles.ucalgary.ca/ann-lee" },
    { card: "degree", id: "ACSC-BSC" }, { card: "degree", id: "ACSC-BSC", plan: "Co-op & internship" },
    { card: "event", id: "Q&A: what's next? 100%", at: 1798570800000 }, { card: "event", id: "Bake Sale", at: 1800025200000, by: "Science & Co" },
    { card: "list", id: "events" }, { card: "list", id: "clubs", q: "chess + go" }, { card: "list", id: "dates", kind: "exams" },
  ];
  for (const l of links) assert.deepEqual(readCard(cardQuery(l)), l);
});

test("a link that is no card, or not a whole one, opens none", () => {
  for (const s of ["", "?b=MS&floor=2", "?course=", "?list=nope", "?event=Chess night", "?event=Chess night&at=soon"]) assert.equal(readCard(s), null, s);
});

test("nothing searched for or picked stays out of the link", () => assert.equal(cardQuery({ card: "list", id: "clubs", q: "", kind: undefined }), "?list=clubs"));

test("every list has a limit of words for its first look", () => {
  const most = JSON.parse(readFileSync(new URL("../../scripts/first-look.json", import.meta.url), "utf8"));
  assert.deepEqual(LISTS.filter((id) => !most[id]), [], "add it to scripts/first-look.mjs, and its limit to first-look.json");
});
