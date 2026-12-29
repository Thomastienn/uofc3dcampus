/**
 * What public sources say, or let us work out, about a place: `data/findings/<topic>.json` -> `FindingsFile`.
 * Terms in GLOSSARY.md. One topic per file and one script per file, so that two scripts never write the same one.
 * `scripts/findings.py` checks and writes a file; `tests/test_findings.py` checks every committed one.
 */

/** fact: a source states it. signal: a count that hints at something it does not state. guess: worked out. unknown: read, not said. */
export type Mark = "fact" | "signal" | "guess" | "unknown";

export interface FindingSource {
  name: string;
  url: string;
  /** Licence as the source states it, null where it states none. */
  licence: string | null;
  /** The day we read it, "2026-12-21". */
  read: string;
  /** The day a page we read by hand was first seen without something we took from it (data/page_facts.json). */
  changed?: string;
  /** What the source says of its own age, as printed: "2018/19", "Updated April 2026". Null where it gives none. */
  made: string | null;
}

/** How a signal or a guess was worked out. */
export interface Method {
  formula: string;
  /** What it was tested against, with the result. Null when it was not tested: the card then says so. */
  check: string | null;
  /** What would make it wrong. */
  wrongIf: string;
}

export interface Finding {
  /** Stable name of the kind of thing said, "energy-per-m2": the same key means the same thing in every place. */
  key: string;
  /** What the card calls it. */
  label: string;
  /** Null only when unknown. */
  value: string | number | null;
  unit?: string;
  mark: Mark;
  /** Ids in the file's `sources`, at least one. */
  sources: string[];
  /** The day, month, year or period it was true, as "2018/19". Not the day it was read. */
  asOf?: string;
  /** Id in the file's `methods`: required for a guess, allowed for a signal. */
  method?: string;
  /** One plain sentence, only where the value would mislead without it. */
  note?: string;
  /** The same thing over time, oldest first. A gap in the source stays a gap. */
  series?: Series[];
}

/** One unbroken run: where the source changes its unit or its way of counting, a new Series starts. */
export interface Series { label?: string; unit?: string; points: [year: number, value: number][] }

/** Something at a spot of its own, such as an AED or a street corner where the City counted. */
export interface Spot {
  id: string;
  kind: string;
  name: string;
  /** Building code, floor id ("ST/F01") and room label as on our plan; each only as far as the source says. */
  building?: string;
  floor?: string;
  room?: string;
  /** World Geodetic latitude and longitude, where the source gives them. */
  at?: [lat: number, lon: number];
  findings: Finding[];
}

export interface FindingsFile {
  formatVersion: 1;
  /** The file's name without .json. */
  topic: string;
  /** The card's heading for it: "Energy". */
  title: string;
  sources: Record<string, FindingSource>;
  methods: Record<string, Method>;
  /** By building code ("ST"), room ("ST 140"), course ("CPSC 219"), faculty ("faculty:Science") or "campus". */
  places: Record<string, Finding[]>;
  spots: Spot[];
}
