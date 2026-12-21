// Made-up findings for the tests and for looking at the cards (scripts/found-fixture.ts): no value here is true of any place.
import type { FindingsFile } from "../../../schema/findings.ts";

const sources = {
  a: { name: "Made-up register", url: "https://example.org/a", licence: "Example Licence", read: "2026-12-20", made: "2023/24" },
  b: { name: "Made-up survey", url: "https://example.org/b", licence: null, read: "2026-12-21", made: null },
};
const file = (topic: string, title: string, rest: Partial<FindingsFile>): FindingsFile => ({ formatVersion: 1, topic, title, sources, methods: {}, places: {}, spots: [], ...rest });
/** buildings: the codes given an energy figure, so that a test or a check can fill the map mode. */
export const fixture = (buildings: string[]): FindingsFile[] => [
  file("energy", "Energy", {
    methods: { share: { formula: "The made-up total divided by the floor area.", check: null, wrongIf: "If the floor area changed since." } },
    places: Object.fromEntries(buildings.map((b, i) => [b, [
      { key: "energy-per-m2", label: "Energy per m²", value: 101 + i * 7, unit: "kWh", mark: "guess" as const, method: "share", sources: ["a", "b"], asOf: "2023",
        series: [{ points: [[2012, 150], [2013, 148], [2014, 160], [2017, 131], [2018, 120]] as [number, number][] }, { label: "By meter", points: [[2020, 90], [2021, 97], [2022, 99], [2023, 101 + i * 7]] as [number, number][] }] },
      { key: "energy-star", label: "Energy score", value: null, mark: "unknown" as const, sources: ["b"] },
    ]])),
  }),
  file("history", "History", { places: { ST: [{ key: "named-for", label: "Named for", value: "A made-up person", mark: "fact", sources: ["a"], asOf: "1970" }], "st 140": [{ key: "renovated", label: "Last renovated", value: 2009, unit: "year", mark: "fact", sources: ["a"] }] } }),
  file("rooms-and-seats", "Rooms and seats", { places: { ST: [{ key: "classroom-seats", label: "Classroom seats", value: 1234, unit: "seats", mark: "signal", sources: ["b"], note: "Seats, not people." }] } }),
  file("courses", "Courses", { places: { "CPSC 219": [{ key: "fill", label: "Seats taken, last three years", value: 87.5, unit: "%", mark: "signal", sources: ["b"], series: [{ points: [[2022, 80], [2023, 85], [2024, 98]] }] }] } }),
  file("growth", "Students", { places: {
    campus: [{ key: "students", label: "Students", value: 31234, unit: "students", mark: "fact", sources: ["a"], asOf: "2024", series: [{ points: [[2008, 21000], [2009, 21500], [2010, 22222], [2011, 23000], [2012, 24400], [2013, 25000], [2014, 31234]] }] }],
    "faculty:Science": [{ key: "students", label: "Students", value: 5432, unit: "students", mark: "fact", sources: ["a"], asOf: "2024" }],
  } }),
  file("safety", "Safety", { spots: [
    { id: "aed-st-1", kind: "aed", name: "AED by the made-up desk", building: "ST", floor: "ST/F01", room: "140", findings: [{ key: "access", label: "Open", value: "When the building is", mark: "fact", sources: ["a"] }] },
    { id: "aed-ms", kind: "aed", name: "AED, Math Sciences", building: "MS", findings: [] },
    { id: "phone-1", kind: "help-phone", name: "Help phone 1", at: [51.0785, -114.13], findings: [] },
  ] }),
  file("counts", "Street counts", { spots: [{ id: "count-1", kind: "street-count", name: "Made-up Dr at Example Gate", at: [51.079, -114.133], findings: [{ key: "vehicles", label: "Vehicles on a weekday", value: 12345, unit: "a day", mark: "fact", sources: ["b"], asOf: "2022" }] }] }),
];
