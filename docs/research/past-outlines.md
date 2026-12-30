# Past course outlines

Where outlines of past terms can be read without a login, checked on 2026-12-19. Built: `scripts/fetch_past_outlines.py` writes `data/past_outlines.json`, links only. What the outlines on Science's own pages say is read by `scripts/fetch_outline_facts.py`; those of the other sources are only linked.

## Used

| Source | Holds |
|---|---|
| [Science, Courses and outlines](https://science.ucalgary.ca/courses-and-outlines) | Spring 2024 on, ten departments. `scripts/fetch_outlines.py`. From Winter 2027 (seen 2026-12-29) the pages link another site, `bridgeworks.science.ucalgary.ca/public/course-outlines/<term>/<department>`, which adds each outline once it is approved |
| Social Work, four pages (BSW, MSW, PhD, certificates) | Winter 2019 to Winter 2027. A few of its own links answer 404 and are left out |
| [Architecture, Planning and Landscape, Course outline directory](https://sapl.ucalgary.ca/current-students/resources/course-outline-directory) | Fall 2023 to Spring 2026 |
| [Internet Archive](https://web.archive.org/) | The old department sites, 2003 to spring 2024, most of it 2007 to spring 2023: nearly all of Arts, some of Science and Nursing |

The old department sites ran one system that named every file `ECON203-W2017-LEC1-outline.pdf`: course, term (`F`, `W`, `P` for spring, `S` for summer) and section. The university's own copies answer 404 since the sites closed. The Archive's index (`https://web.archive.org/cdx/search/cdx`) lists its copies of them. Fifteen files opened at random all held the course and term their name says.

Its index is often overloaded: 502, 503 and 504 there mean "ask again", not "nothing kept". The department addresses are not all obvious: Anthropology and Archaeology are `antharky`, languages `slllc`, performing arts `scpa`, Psychology `psyc`.

## Not used

| Source | Why |
|---|---|
| [University Archives](https://libguides.ucalgary.ca/universityarchives/courseoutlines) | Over 60,000 outlines, 1966 to 2023, but only by email request (`asc@ucalgary.libanswers.com`) |
| Digital Collections | Part of the same, to view only. An item page answered 403 |
| Werklund (Education) | Its page of past terms answered 403. The Archive has 39 older files with no common naming |
| Haskayne (Business) | The Archive kept course pages from 2007 to 2019. The one opened links no outline. Files under `haskayne.ucalgary.ca/sites/` are not known: the index timed out |
| Schulich (Engineering) | Ten files of 2010 found. Files under `schulich.ucalgary.ca/sites/` are not known: the index timed out |
| Law | Not known: the index timed out |
| Arts since 2023 | No public page found. Its courses post outlines in D2L, which needs a login |

## Limits

- The archived sites do not change, so only `--archive` reads them again.
- A course number can have been another course years ago. The card says so.
- 2,700 more course codes have outlines but are not in today's calendar (topics, retired courses), so no card shows them.
- Old names such as `psychology.ucalgary.ca/students/courses/outlines/w05/375Antle.pdf` are kept under `unread`.
