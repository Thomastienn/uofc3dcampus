// The owner's word on notes (src/notes/keep.ts). `npm run notes` lists those reported by a reader, then those held by the check; `npm run notes keep 12`
// lets number 12 through for good, `npm run notes hide 12` takes any note down, and both take several numbers. It shows on the map within five minutes.
// `npm run discords` does the same for the class servers students added (src/discord/keep.ts), at once.
import { spawnSync } from "node:child_process";

const args = process.argv.slice(2), table = args[0] === "discords" ? args.shift() : "notes", what = table === "notes" ? "place, text" : "course, term, name, members, 'discord.gg/' || code AS invite";
const [verb, ...ns] = args, state = new Map([["keep", "kept"], ["hide", "hidden"]]).get(verb);
if (verb && !(state && ns.length && ns.every((n) => /^\d+$/.test(n)))) {
  console.error(`npm run ${table}, npm run ${table} keep <number>..., or npm run ${table} hide <number>...`);
  process.exit(1);
}
const sql = state ? `UPDATE ${table} SET state = '${state}' WHERE n IN (${ns}) RETURNING n, state, ${what}`
  : `SELECT n, state, day, ${what} FROM ${table} WHERE state IN ('held', 'reported', 'flagged') ORDER BY state = 'held', n DESC LIMIT 100`;
process.exit(spawnSync("npx", ["wrangler", "d1", "execute", "campusfinder-reports", "--remote", "--command", sql], { stdio: "inherit" }).status ?? 1);
