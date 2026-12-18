import assert from "node:assert/strict";
import { test } from "node:test";
import { UTC_OFFSET } from "./read.ts";
import { readShows, titleCase } from "./shows.ts";

const EV = "https://events.ucalgary.ca/arts/creative-performing-arts/event";
// cut from the page as read on 2026-12-18; descriptions and directors' names are replaced by "Text"
const PAGE = `<h1>Creative and Performing Arts 2026-27 Season</h1>
<img class="img-fluid" src="/d.jpg" alt="University of Calgary SCPA Dance 2023-24 Season" />
<h4><a href="//events.ucalgary.ca/arts/creative-performing-arts/event/520603-morflix"><strong>MoRFlix</strong></a></h4><p>Text&nbsp;<br><strong>NOVEMBER 19 &nbsp;• 7:00 PM • Contemporary Calgary</strong></p><h4><a href="${EV}/520596-transform"><strong>TransFoRM</strong></a></h4><p>Text&nbsp;<br><strong>NOVEMBER 21 &amp; 22 • 7:30 PM • UNIVERSITY THEATRE • $22/$17</strong></p><h4><a href="${EV}/520606-dancenoon"><strong>DANCE@NOON</strong></a></h4><p>Text<br><strong>NOVEMBER 30 - DECEMBER 2 • 12:00 PM • UNIVERSITY THEATRE • FREE</strong></p><h4><a href="${EV}/520609-proseries "><strong>PRO SERIES&nbsp;</strong></a></h4><p><br><strong>FEBRUARY 26 &amp; 27 • 7:30 PM • REEVE THEATRE • $22/$17</strong></p><h4><a href="${EV}/520610-mainstage-dance "><strong>MAINSTAGE DANCE</strong></a></h4><p>Text<br><strong>MARCH 11–13 • 7:30 PM • UNIVERSITY THEATRE • $22/$17</strong></p>
<img src="/a.jpg" alt="University of Calgary, School of Creative and Performing Arts, Division of Drama, 2023-43 Season" />
<h4><a href="${EV}/520699-yet-i-am">YET I AM</a></h4><p>Text<br><strong>OCTOBER 30 - NOVEMBER 1 • REEVE THEATRE • $25/$20</strong><br><strong>Due to unforeseen circumstances, the 4 pm performance on Saturday, October 31<sup>st</sup> has been cancelled.</strong></p>
<img src="/m.jpg" alt="University of Calgary, School of Creative and Performing Arts, Division of Music, 2023-43 Season" />
<h2> Faculty and Friends Concert Series </h2><p>Text</p><h4><a href="${EV}/520411-penderecki">PENDERECKI STRING QUARTET</a></h4><p>Text<br><strong>MARCH 5 • 7:30 PM • BELLA CONCERT HALL •&nbsp;</strong></p><h4>&nbsp;</h4>
<h4><a href="${EV}/521663-rbc ">RBC CALGARY PHILHARMONIC CONCERTO CONCERT</a></h4><p>Text<br><strong>FEBRUARY 24 • 7:30 PM • ECKHARDT-GRAMATTÉ HALL • $14/11</strong></p>
<h2> UCalgary Music Ensemble </h2>
<p><a href="${EV}/520338-wind"><strong>WIND ENSEMBLE &amp; SYMPHONIC BAND</strong></a><br>Text<br><strong>OCTOBER 6 • 7:30 PM • ECKHARDT-GRAMATTÉ HALL • $14/$11</strong></p><p><strong>UCALGARY CHORUS WITH THE CALGARY BACH SOCIETY</strong><br>Text<br><strong>NOVEMBER 22 • KNOX UNITED CHURCH &nbsp;</strong></p><p><a href="${EV}/520360-chamber "><strong>CHAMBER MUSIC</strong> <strong>ENSEMBLE</strong></a><br>Text<br><strong>NOVEMBER 25• 12 PM • ECKHARDT-GRAMATTÉ HALL • FREE</strong></p>`;

const shows = readShows(PAGE, "The school");
const wall = (ms: number) => new Date(ms + UTC_OFFSET).toISOString().slice(0, 16).replace("T", " ");

test("every show of the season page: title, days on Calgary's clock, hall and price as printed", () => {
  assert.deepEqual(shows.map((e) => [e.title, e.missing === "time" ? wall(e.start).slice(0, 10) : wall(e.start), e.place, e.price]), [
    ["MoRFlix", "2026-11-19 19:00", "Contemporary Calgary", ""],
    ["TransFoRM", "2026-11-21 19:30", "University Theatre", "$22/$17"],
    ["TransFoRM", "2026-11-22 19:30", "University Theatre", "$22/$17"],
    ["Dance@Noon", "2026-11-30 12:00", "University Theatre", "Free"],
    ["Dance@Noon", "2026-12-01 12:00", "University Theatre", "Free"],
    ["Dance@Noon", "2026-12-02 12:00", "University Theatre", "Free"],
    ["Pro Series", "2027-02-26 19:30", "Reeve Theatre", "$22/$17"],
    ["Pro Series", "2027-02-27 19:30", "Reeve Theatre", "$22/$17"],
    ["Mainstage Dance", "2027-03-11 19:30", "University Theatre", "$22/$17"],
    ["Mainstage Dance", "2027-03-12 19:30", "University Theatre", "$22/$17"],
    ["Mainstage Dance", "2027-03-13 19:30", "University Theatre", "$22/$17"],
    ["Yet I Am", "2026-10-30", "Reeve Theatre", "$25/$20"],
    ["Yet I Am", "2026-10-31", "Reeve Theatre", "$25/$20"],
    ["Yet I Am", "2026-11-01", "Reeve Theatre", "$25/$20"],
    ["Penderecki String Quartet", "2027-03-05 19:30", "Bella Concert Hall", ""],
    ["RBC Calgary Philharmonic Concerto Concert", "2027-02-24 19:30", "Eckhardt-Gramatté Hall", "$14/11"],
    ["Wind Ensemble & Symphonic Band", "2026-10-06 19:30", "Eckhardt-Gramatté Hall", "$14/$11"],
    ["UCalgary Chorus with the Calgary Bach Society", "2026-11-22", "Knox United Church", ""],
    ["Chamber Music Ensemble", "2026-11-25 12:00", "Eckhardt-Gramatté Hall", "Free"],
  ]);
});

test("a show's link, its section, off campus, and no text but its own", () => {
  const of = (title: string) => shows.find((e) => e.title.startsWith(title))!;
  assert.deepEqual([of("MoRFlix").url, of("Pro").url, of("UCalgary Chorus").url], [`${EV}/520603-morflix`, `${EV}/520609-proseries`, ""]);
  assert.deepEqual([of("MoRFlix").tags, of("Yet").tags, of("Penderecki").tags, of("Chamber").tags], [["Dance", "Off-Campus"], ["Drama"], ["Music", "Concert", "Off-Campus"], ["Music", "Concert"]]);
  assert.doesNotMatch(JSON.stringify(shows), /Text|cancelled/);
});

test("no end is made up, and a day with no time is the whole day", () => {
  const [film, play] = [shows[0], shows.find((e) => e.missing === "time")!];
  assert.deepEqual([film.missing, film.end - film.start, play.end - play.start, play.allDay], ["end", 0, 864e5, undefined]);
});

test("a page with no season or not one show that reads throws, so the last good shows stay", () => {
  const page = (line: string) => `<h1>Arts 2026-27 Season</h1><h4>SHOW</h4><p><strong>${line}</strong></p>`;
  assert.equal(readShows(page("MARCH 1 • FREE"), "x").length, 1);
  assert.throws(() => readShows("<h1>Arts 2026-27 Season</h1><p>A description is no title<br><strong>MARCH 1 • FREE</strong></p>", "x"));
  for (const bad of [PAGE.replace("2026-27 Season", "Season"), page("Coming soon"), page("FEBRUARY 30 • FREE"), page("MARCH 9 - 2 • FREE"), "<html></html>"]) assert.throws(() => readShows(bad, "x"));
});

test("capitals to title case", () => {
  for (const [from, to] of [
    ["THE PARLIAMENT OF THE BIRDS", "The Parliament of the Birds"],
    ["E-GRE WINNER'S TOUR", "E-Gre Winner's Tour"],
    ["FINAL ROUND AUDITIONS FOR THE RBC CALGARY PHIL", "Final Round Auditions for the RBC Calgary Phil"],
    ["THE ELEVATOR PROJECT - THE UNDERGRADUATE COLLECTIVE", "The Elevator Project - The Undergraduate Collective"],
    ["ECKHARDT-GRAMATTÉ HALL", "Eckhardt-Gramatté Hall"],
    ["TransFoRM", "TransFoRM"],
  ]) assert.equal(titleCase(from), to);
});
