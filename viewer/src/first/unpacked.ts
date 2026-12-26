// The files the map is drawn from, as the worker (unpack.ts) unpacks them. index.html has started it with what the first view shows, so
// that is being unpacked, or is here already, by the time this code runs.
import type { Answer, File, Files } from "./unpack";

type Heard = MessageEvent<Answer> | ErrorEvent;
declare global {
  /** index.html: the worker, the files it was asked for, and what it has said so far. */
  var first: { worker: Worker; files: File[]; heard: Heard[] } | undefined;
}

let worker: Worker | undefined;
/** The files asked for: `ready` until someone takes them, `waiting` until they are in, `asked` once the worker is told, which may be later. */
const ready = new Map<File, Promise<Files[File]>>(), waiting = new Map<File, (a: Answer) => void>(), asked = new Set<File>();

const expect = (file: File) => new Promise<Files[File]>((done, failed) => waiting.set(file, ({ got, error }) => (got ? done(got) : failed(new Error(error)))));

/** The worker broke, or never started, and no other has answered since. One more is tried: a phone that changes networks loses all that is on its way. */
let broke = false;
const tell = (a: Answer) => (waiting.get(a.file)?.(a), waiting.delete(a.file), asked.delete(a.file));
function hear(e: Heard) {
  if ("data" in e) (broke = false), tell(e.data);
  else {
    worker?.terminate(), (worker = undefined); // what is asked of it gets no answer
    if (!broke) (broke = true), ask([...asked]);
    else for (const file of asked) tell({ file, error: e.message || "the worker did not start" });
  }
  leave();
}
function ask(files: File[]) {
  if (!worker) worker = new Worker(new URL("./unpack.ts", import.meta.url), { type: "module" }), (worker.onmessage = worker.onerror = hear);
  for (const file of files) asked.add(file);
  worker.postMessage(files);
}
/** The worker ends, and its memory with it, once all that was asked for is in and taken: the next to ask starts another. */
const leave = () => setTimeout(() => waiting.size || ready.size || (worker?.terminate(), (worker = undefined)));

if (globalThis.first) {
  const { files, heard } = globalThis.first;
  worker = globalThis.first.worker;
  for (const file of files) {
    const p = expect(file);
    p.catch(() => {}); // whoever takes it reports it; untaken until then, it would count as unhandled
    ready.set(file, p), asked.add(file);
  }
  worker.onmessage = worker.onerror = hear;
  heard.forEach(hear);
}

/** `file`, unpacked: fetched now, or once `after` has settled. It is handed out once, as the caller puts it on the GPU: asked for again, it is fetched again. */
export function unpacked<F extends File>(file: F, after?: Promise<unknown>): Promise<Files[F]> {
  const p = ready.get(file) ?? expect(file), had = ready.delete(file), now = () => ask([file]);
  if (had) leave();
  else void (after ? after.then(now, now) : now());
  return p as Promise<Files[F]>;
}
