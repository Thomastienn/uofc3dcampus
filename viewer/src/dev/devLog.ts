// ?dev: every console message and uncaught error also shown on screen, so nothing fails silently.
// Plain DOM (not the React UI) so it catches what happens before the UI mounts.

const KINDS = ["log", "info", "warn", "error"] as const;
type Kind = (typeof KINDS)[number];
const COLOR: Record<Kind, string> = { log: "#ddd", info: "#9cf", warn: "#ffb21a", error: "#ff6b6b" };
/** ms a non-error line stays (errors stay until clicked), lines shown at most. */
const KEEP = 10e3, MAX = 8;

/** A console call's arguments as one line of text: %c styling dropped, errors by message. */
export function line(args: unknown[]) {
  const a = [...args];
  if (typeof a[0] === "string" && a[0].includes("%c")) {
    const n = a[0].split("%c").length - 1;
    a.splice(1, n); // the CSS for each %c
    a[0] = a[0].replaceAll("%c", "");
  }
  return a.map(text).join(" ");
}

function text(v: unknown) {
  if (typeof v === "string") return v;
  if (v instanceof Error) return `${v.name}: ${v.message}`;
  try {
    return JSON.stringify(v) ?? String(v);
  } catch {
    return String(v);
  }
}

export function devLog() {
  const box = document.createElement("div");
  box.className = "devlog"; // ?shot hides it (style.css)
  box.style.cssText =
    "position:fixed;left:8px;bottom:40px;z-index:9999;display:flex;flex-direction:column;align-items:flex-start;gap:4px;" +
    "max-width:min(560px,calc(100vw - 16px));pointer-events:none;font:12px/1.4 ui-monospace,monospace";
  document.body.append(box);
  let last: { el: HTMLElement; msg: string; n: number } | undefined;

  function show(kind: Kind, args: unknown[]) {
    const msg = line(args);
    if (last?.el.isConnected && last.msg === msg) {
      last.el.textContent = `${msg}  ×${++last.n}`; // a repeat (one per frame, say) counts up, not floods
      return;
    }
    const el = document.createElement("div");
    el.textContent = msg;
    el.title = "Click to dismiss";
    el.style.cssText = `background:rgba(0,0,0,.8);color:${COLOR[kind]};padding:4px 8px;border-radius:6px;white-space:pre-wrap;word-break:break-word;pointer-events:auto;cursor:pointer`;
    el.onclick = () => el.remove();
    box.append(el);
    last = { el, msg, n: 1 };
    while (box.childElementCount > MAX) box.firstElementChild!.remove();
    if (kind !== "error") setTimeout(() => el.remove(), KEEP);
  }

  for (const kind of KINDS) {
    const orig = console[kind].bind(console);
    console[kind] = (...a: unknown[]) => (orig(...a), show(kind, a));
  }
  addEventListener("error", (e) => show("error", [e.error ?? e.message]));
  addEventListener("unhandledrejection", (e) => show("error", ["Unhandled promise:", e.reason]));
}
