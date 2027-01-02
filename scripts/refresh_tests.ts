// Asks the repo's own tests about files scripts/refresh.ts read again: bakes what the files feed, as CI does, then runs the tests
// that read them or what came of them. A script reads a file when its text names it: "places.json", `enrolment/${term}.json`, "osm".
// Run by itself it prints the viewer tests that read git-ignored data, by path from viewer/: .githooks/verify-staged asks.
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, dirname, join } from "node:path";

const MINUTES = 40; // one bake, or all the tests: far over what CI takes, so that only a hang ends there

/** What scripts call a path under data/: its folder, else the file without .json. */
const nameOf = (file: string) => (file.includes("/") ? file.slice(0, file.indexOf("/")) : basename(file, ".json"));
const names = (text: string, name: string) => new RegExp(`["'\`/}]${name.replaceAll(/\W/g, "\\$&")}(\\.json|/|["'\`])`).test(text);

/** A script's own text without the modules it imports, whose paths read like data; but with the data they or it import. */
function textOf(path: string, seen = new Set([path])): string {
  let extra = "";
  const own = readFileSync(path, "utf8").replace(/^(?:import|export)\b[^;]*?\bfrom\s+"(\.[^"]+)".*$/gm, (line, to: string) => {
    if (to.endsWith(".json")) return line;
    const next = join(dirname(path), to);
    if (seen.has(next) || !existsSync(next)) return "";
    seen.add(next);
    const text = textOf(next, seen);
    // a bake is written in several files; of an app module only what it imports is read in a test
    extra += dirname(next).endsWith("/bake") ? text : (text.match(/^import\b.*\.json".*$/gm) ?? []).join("\n");
    return "";
  });
  return `${own}\n${extra}`;
}

/** The commands that make the git-ignored files of data/, in order. */
function bakes(root: string): { command: string[]; cwd: string; path: string }[] {
  const viewer = join(root, "viewer"), { scripts } = JSON.parse(readFileSync(join(viewer, "package.json"), "utf8"));
  const graph = join(root, "scripts/build_graph.py");
  return [...(existsSync(graph) ? [{ command: ["python3", graph], cwd: root, path: graph }] : []),
    ...[scripts.bake, scripts.models].flatMap((s?: string) => s?.split(" && ") ?? []).map((c) => ({ command: c.split(" "), cwd: viewer, path: join(viewer, c.split(" ")[1]) }))];
}

/** The tests that read a file of one of these names, and those that failed before (as failing() names them), from the root. */
export function testsOf(root: string, changed: string[], failed: string[] = []): string[] {
  const files = ["viewer/src", "viewer/bake", "tests"].flatMap((d) => (existsSync(join(root, d)) ? readdirSync(join(root, d), { recursive: true, encoding: "utf8" }).map((f) => `${d}/${f}`) : []));
  return files.filter((f) => /\.test\.ts$|\/test_\w+\.py$/.test(f)).filter((f) => {
    if (failed.some((t) => t.startsWith(`${basename(f)}: `) || t.startsWith(`${f}::`))) return true;
    const text = textOf(join(root, f));
    return changed.some((n) => names(text, n));
  }).sort();
}

/** The tests, and bakes, that fail with these files (data/...) as they now are, by name. Those that failed before are run in any case. */
export function failing(root: string, files: string[], failed: string[] = []): string[] {
  const env: NodeJS.ProcessEnv = { ...process.env };
  delete env.NODE_TEST_CONTEXT; // set under node --test: a run in it would report to that one
  const run = ([name, ...args]: string[], cwd: string) => {
    const r = spawnSync(name, args, { cwd, env, encoding: "utf8", maxBuffer: 1 << 30, timeout: MINUTES * 60e3, killSignal: "SIGKILL" });
    return { ok: r.status === 0, out: r.stdout + r.stderr, last: r.error?.message ?? r.stderr.trim().split("\n").filter((l) => /Error\b/.test(l)).at(-1) ?? `exit ${r.status}` };
  };
  const baked = () => {
    const list = spawnSync("git", ["ls-files", "--others", "--ignored", "--exclude-standard", "-z", "--", "data"], { cwd: root, encoding: "utf8", maxBuffer: 1 << 30 }).stdout.split("\0").filter(Boolean);
    return new Map(list.map((f) => [f, createHash("sha1").update(readFileSync(join(root, f))).digest("hex")]));
  };

  const changed = new Set(files.map((f) => nameOf(f.slice("data/".length)))), bad: string[] = [], start = Date.now();
  let was = baked();
  for (const { command, cwd, path } of bakes(root)) {
    const text = textOf(path);
    if (![...changed].some((n) => names(text, n))) continue;
    const r = run(command, cwd);
    if (!r.ok) bad.push(`${basename(path)}: ${r.last}`);
    const now = baked();
    for (const f of new Set([...was.keys(), ...now.keys()])) if (was.get(f) !== now.get(f)) changed.add(nameOf(f.slice("data/".length)));
    was = now;
  }
  const tests = testsOf(root, [...changed], failed), ts = tests.filter((f) => f.endsWith(".ts")), py = tests.filter((f) => f.endsWith(".py")), between = Date.now();
  if (ts.length) {
    const r = run(["node", "--test", "--test-reporter=tap", ...ts.map((f) => f.slice("viewer/".length))], join(root, "viewer"));
    const found = [...r.out.matchAll(/^\s*not ok \d+ - (.*)\n[^]*?location: '(.*?):\d+:\d+'/gm)].map(([, name, file]) => `${basename(file)}: ${name}`);
    bad.push(...(r.ok || found.length ? found : [`the viewer's tests: ${r.last}`]));
  }
  if (py.length) {
    const r = run(["python3", "-m", "pytest", "-q", "--tb=no", "-rfE", ...py], root);
    const found = [...r.out.matchAll(/^(?:FAILED|ERROR) (\S+)/gm)].map(([, name]) => name);
    bad.push(...(r.ok || found.length ? found : [`the Python tests: ${r.last}`]));
  }
  console.log(`tests: ${tests.length} files read ${[...changed].join(", ")}; baked in ${Math.round((between - start) / 1e3)} s, tested in ${Math.round((Date.now() - between) / 1e3)} s${bad.length ? `; failed: ${bad.join("; ")}` : ""}`);
  return [...new Set(bad)];
}

if (import.meta.main) {
  const root = join(import.meta.dirname, ".."), ignored = spawnSync("git", ["ls-files", "--others", "--ignored", "--exclude-standard", "-z", "--", "data"], { cwd: root, encoding: "utf8", maxBuffer: 1 << 30 }).stdout.split("\0").filter(Boolean);
  console.log(testsOf(root, [...new Set(ignored.map((f) => nameOf(f.slice("data/".length))))]).filter((f) => f.startsWith("viewer/")).map((f) => f.slice("viewer/".length)).join("\n"));
}
