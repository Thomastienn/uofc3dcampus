#!/usr/bin/env node
// The Registrar's academic dates -> data/academic_dates.json, read by viewer/src/dates/read.ts as the site's timer does. The
// site uses this file offline and whenever its own copy is older or missing.
// Usage: node scripts/fetch_academic_dates.ts   (then python3 scripts/build_sources.py)
import { writeFileSync } from "node:fs";
import { calgaryNow } from "../viewer/src/booking/slots.ts";
import { PAGE, readDates } from "../viewer/src/dates/read.ts";

const r = await fetch(PAGE, { headers: { "User-Agent": "campus-events-feed-reader/1.0" } });
if (!r.ok) throw new Error(`${PAGE}: ${r.status}`);
const doc = readDates(await r.text(), calgaryNow().slice(0, 10));
writeFileSync(new URL("../data/academic_dates.json", import.meta.url), JSON.stringify(doc, null, 1) + "\n");
console.log(`${doc.covers.join(" to ")}: ${doc.closures.length} closures, ${doc.breaks.length} breaks, ${doc.terms.length} terms, ${doc.other!.length} other entries`);
