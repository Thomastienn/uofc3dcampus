// The owner's word on notes (src/notes/keep.ts). `npm run notes` lists those reported by a reader, then those held by the check; `npm run notes keep 12`
// lets number 12 through for good, `npm run notes hide 12` takes any note down, and both take several numbers. It shows on the map within five minutes.
import { spawnSync } from "node:child_process";

const [verb, ...ns] = process.argv.slice(2), state = new Map([["keep", "kept"], ["hide", "hidden"]]).get(verb);
if (verb && !(state && ns.length && ns.every((n) => /^\d+$/.test(n)))) {
  console.error("npm run notes, npm run notes keep <number>..., or npm run notes hide <number>...");
  process.exit(1);
}
const sql = state ? `UPDATE notes SET state = '${state}' WHERE n IN (${ns}) RETURNING n, state, place, text`
  : "SELECT n, state, day, place, text FROM notes WHERE state IN ('held', 'reported', 'flagged') ORDER BY state = 'held', n DESC LIMIT 100";
process.exit(spawnSync("npx", ["wrangler", "d1", "execute", "campusfinder-reports", "--remote", "--command", sql], { stdio: "inherit" }).status ?? 1);
