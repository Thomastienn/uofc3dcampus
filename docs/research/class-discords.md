# Class Discord servers

Question (2026-12-30): can we collect every Discord server made for a class, the ones students make included?

No list of them can be read by a program, so students add them on the course card (`viewer/src/discord/`).

| Source | What it gives | Use |
|---|---|---|
| r/UCalgary, by the PullPush archive | Reddit itself answers a program with 403. The last 100 posts with "discord" (Oct 2025 to Oct 2026): 63 name a course in the title, 1 of them has an invite, and that one is dead. Those posts with 76 other posts and comments: 39 invites, 9 alive, 1 of them for a class (Dr. Thorndyke's Physics Lounge, PHYS 223 and 259) | Shows the need, not the servers |
| Discord's Student Hub | Students' own list for the university. Posts of January and August 2026 say class servers are on it (STAT 217, ECON 203, ANTH 201, ENGL 251). Opens only with a university email, and Discord bans accounts run by a program | Linked from the card |
| Discord's server search | `api/v10/discovery/search` answers 404 without an account | None |
| Web search | The Computer Science Undergraduate Society's server and some clubs'; no class servers | None |
| Discord's invite page data, `api/v10/invites/<code>` | Name, description, members, expiry and age mark of one invite, without an account; `robots.txt` allows `/api/v*/invite` | Checks what students add |

Most invites found were dead, probably because one lasts 7 days unless its maker says otherwise. So the card takes only invites that never expire.

UC Davis students keep a directory of the same kind, filled by students: <https://theaggie.org/2021/10/01/uc-davis-student-creates-new-discord-feature-inspired-by-uc-davis-discord-directory/>.
