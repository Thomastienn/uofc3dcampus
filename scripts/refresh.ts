// Reads again what viewer/bake/due.ts says is due, one source at a time, and keeps a source's files only when all went well.
//
// Usage: node scripts/refresh.ts --group daily|map|slow [--only id,...] [--dry] --report <file.json>
//   --only  these sources, due or not, and those they need (--group may be left out)
//   --dry   only print what is due and the commands
//
// A source that worked, and whose new files pass the tests that read them, is staged (git add), with the builds that depend on it; one
// that did not is put back as it was staged or committed. So the index always holds whole sources: commit it with a plain `git commit`,
// and a run that was stopped halfway can be started again. Needs coreutils' `timeout`, and data/ baked (npm run bake, npm run models).
// It starts only when data/ has nothing unstaged but what a stopped run left.
//
// The report, written again after each source: {ran, group, sources: [Line]}. Exits 0 when sources failed, not 0 when it broke itself.
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { dataIn, DERIVED, inFiles, SOURCES, states, type Derived, type Source, type State } from "../viewer/bake/due.ts";
import { lost } from "./refresh_check.ts";
import { failing } from "./refresh_tests.ts";

/** age, limit: in days, of the data left in place; age null: never read. late: over twice the limit or 10 days past it, whichever is longer.
 *  notes: what its scripts print after "NOTE: ", such as a new name that a hand-made list does not know. */
export interface Line { id: string; status: "refreshed" | "unchanged" | "failed"; why: string; age: number | null; limit: number; late: boolean; notes?: string[] }
export interface Report { ran: string; group: string | null; sources: Line[] }
/** failing: the tests that fail with these files as they now are, by name; those that failed before are run in any case (scripts/refresh_tests.ts). */
interface Job { root: string; table: Source[]; derived: Derived[]; failing: (files: string[], failed?: string[]) => string[]; group?: string; only?: string[]; today: string; report?: string }

class Failed extends Error {}

const wanted = (table: Source[], group?: string, only?: string[]) => {
  for (const id of only ?? []) if (!table.some((s) => s.id === id)) throw new Error(`no source ${id}: ${table.map((s) => s.id).join(", ")}`);
  const ids = new Set(only);
  for (const s of [...table].reverse()) if (ids.has(s.id)) s.needs?.forEach((n) => ids.add(n));
  const of = table.filter((s) => (!group || s.group === group) && (!only || ids.has(s.id)));
  if (!of.length) throw new Error(`no source in group ${group}`);
  return of;
};
const commands = (s: State, today: string) => (Array.isArray(s.source.run) ? s.source.run : s.source.run(s.due, today));
const isDue = (s: State, only?: string[]) => !!only || !!s.why;

export function refresh({ root, table, derived, failing, group, only, today, report }: Job): Report {
  const git = (...args: string[]) => execFileSync("git", args, { cwd: root, encoding: "utf8", maxBuffer: 1 << 30 });
  const names = (out: string) => out.split("\0").filter(Boolean);
  const changed = () => names(git("diff", "--name-only", "-z", "--", "data"));
  const added = () => names(git("ls-files", "--others", "--exclude-standard", "-z", "--", "data"));
  const restore = (of = (_: string) => true) => {
    const files = changed().filter(of);
    if (files.length) git("checkout", "-q", "--", ...files);
    for (const f of added().filter(of)) rmSync(join(root, f));
  };
  const data = dataIn(join(root, "data/"));
  const notes: string[] = []; // of the source being read

  function run(command: string, minutes: number) {
    console.log(`$ ${command}`);
    const [name, ...args] = command.split(" ");
    const r = spawnSync("timeout", ["--kill-after=10", `${minutes}m`, name, ...args], { cwd: root, encoding: "utf8", maxBuffer: 1 << 30 });
    if (r.error) throw r.error;
    console.log(r.stdout + r.stderr);
    notes.push(...[...r.stdout.matchAll(/^NOTE: (.+)$/gm)].map((m) => m[1]));
    const lines = (r.stderr.trim() || r.stdout.trim()).split("\n"), last = (lines.filter((l) => /^[\w.]*Error\b/.test(l)).at(-1) ?? lines.at(-1)!).slice(0, 300);
    if (r.status === 124 || r.status === 137 || r.signal) throw new Failed(`${command}: not done after ${minutes} minutes`);
    if (r.status) throw new Failed(`${command}: ${last || `exit ${r.status}`}`);
  }

  function check(files: string[], source: Source) {
    for (const path of files) {
      const file = path.slice("data/".length);
      if (!inFiles(file, [...source.files, ...derived.flatMap((x) => x.files)])) throw new Failed(`wrote ${path}, which is none of its files (viewer/bake/due.ts)`);
      if (!existsSync(join(root, path))) {
        if (!source.mayGo?.(file, data)) throw new Failed(`${path} is gone`);
        continue;
      }
      let after: unknown;
      try { after = JSON.parse(readFileSync(join(root, path), "utf8")); } catch (e) { throw new Failed(`${path} is no JSON: ${(e as Error).message}`); }
      const before = git("ls-files", "--", path) && git("show", `:${path}`);
      const why = before && !source.own && lost(JSON.parse(before), after, today, source);
      if (why) throw new Failed(`${path}: ${why}`);
    }
  }

  /** Runs a source and the builds that depend on what it changed. -> the files that are new. */
  function attempt(s: State): string[] {
    for (const c of commands(s, today)) run(c, s.source.minutes);
    const files = () => [...changed(), ...added()];
    check(files(), s.source);
    for (const d of derived) if (files().some((f) => inFiles(f.slice("data/".length), d.from) && !inFiles(f.slice("data/".length), d.files))) run(d.run, 10);
    const now = files();
    check(now, s.source);
    if (now.length) {
      ask(now);
      git("add", "-A", "--", ...now);
    }
    return now;
  }

  /** Runs the tests that read the new files. A test that fails with the old ones too is not the source's fault. */
  function ask(files: string[]) {
    const bad = failing(files);
    if (!bad.length) return;
    const kept = files.map((f) => [join(root, f), existsSync(join(root, f)) ? readFileSync(join(root, f)) : null] as const);
    restore();
    const before = failing(files, bad), broken = bad.filter((t) => !before.includes(t));
    if (broken.length) throw new Failed(`with its new files a test fails, ${broken.slice(0, 3).join("; ")}${broken.length > 3 ? ` and ${broken.length - 3} more` : ""}`);
    for (const [path, text] of kept) if (text) writeFileSync(path, text); else rmSync(path);
    failing(files); // bakes them again
  }

  // names the source being read: what it left behind when it was stopped is ours to undo, anything else is someone's work
  const mark = join(git("rev-parse", "--absolute-git-dir").trim(), "refresh-running");
  if (existsSync(mark)) {
    const id = readFileSync(mark, "utf8"), files = [...(table.find((s) => s.id === id)?.files ?? []), ...derived.flatMap((d) => d.files)];
    restore((f) => inFiles(f.slice("data/".length), files));
  }
  const dirty = [...changed(), ...added()];
  if (dirty.length) throw new Error(`commit, stage or undo these first, as a failed source is put back: ${dirty.join(", ")}`);
  rmSync(mark, { force: true });

  const out: Report = { ran: new Date().toISOString(), group: group ?? null, sources: [] };
  const done = new Set<string>(), chosen = wanted(table, group, only);
  for (const { id, needs, own } of chosen) {
    // asked again each time: a source before it can have made it due (a new term has no enrolment yet)
    const now = () => states(chosen, data, today).find((s) => s.source.id === id)!;
    const before = now();
    let status: Line["status"] = "unchanged", reason = before.age === undefined ? "not due" : `not due: read ${before.age} days ago, limit ${before.days}`;
    if (isDue(before, only)) {
      try {
        const missing = needs?.find((n) => !done.has(n));
        if (missing) throw new Failed(`needs ${missing}, which failed`);
        writeFileSync(mark, id);
        const files = attempt(before);
        done.add(id);
        status = files.length ? "refreshed" : "unchanged";
        reason = files.length ? before.why ?? "asked for" : "read again, nothing new";
      } catch (e) {
        restore();
        if (!(e instanceof Failed)) throw e;
        status = "failed";
        reason = e.message;
      } finally {
        rmSync(mark, { force: true });
      }
    }
    // a part never read has no age to go by: late as soon as it fails, like what we make ourselves
    const left = now(), late = left.late || (status === "failed" && (!!own || left.due.some((r) => !r.read)));
    out.sources.push({ id, status, why: reason, age: left.age ?? null, limit: left.days, late, ...(notes.length && { notes: [...new Set(notes.splice(0))] }) });
    console.log(`${id}: ${status}, ${reason}${late ? " (LATE)" : ""}`);
    if (report) writeFileSync(report, JSON.stringify(out, null, 1) + "\n");
  }
  return out;
}

if (import.meta.main) {
  const { values } = parseArgs({ options: { group: { type: "string" }, only: { type: "string" }, dry: { type: "boolean" }, report: { type: "string" } } });
  const { group, report } = values, only = values.only?.split(",");
  if (!group && !only) throw new Error("--group or --only: see the top of scripts/refresh.ts");
  const root = join(import.meta.dirname, ".."), today = new Date().toISOString().slice(0, 10);
  if (values.dry) {
    for (const s of states(wanted(SOURCES, group, only), dataIn(join(root, "data/")), today)) {
      console.log(`${s.source.id}: ${s.why ? `due, ${s.why}` : `not due, read ${s.age} days ago, limit ${s.days}`}${s.late ? " (LATE)" : ""}`);
      if (isDue(s, only)) for (const c of commands(s, today)) console.log(`  $ ${c}`);
    }
  } else refresh({ root, table: SOURCES, derived: DERIVED, failing: (files, failed) => failing(root, files, failed), group, only, today, report });
}
