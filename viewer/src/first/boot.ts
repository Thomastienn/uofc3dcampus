import { fakeProgress } from "../ui/fakeProgress";
import { TIPS } from "../ui/tips";

// Site storage blocked (a browser setting): any touch of localStorage throws or finds none, which stopped the start-up behind the
// loading screen. Settings then last for the visit. Here because main.ts and the overlay read storage only after this has run.
try {
  localStorage.getItem("");
} catch {
  const kept = new Map<string, string>();
  const value = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, `${v}`), removeItem: (k: string) => void kept.delete(k) };
  Object.defineProperty(globalThis, "localStorage", { value });
}

/** The loading screen in index.html: it paints with the page, so this only fills it in and lifts it. */
const el = document.getElementById("boot")!;
const $ = (s: string) => el.querySelector<HTMLElement>(s)!;
$(".boot-tip").textContent = TIPS[Math.floor(Math.random() * TIPS.length)];

// eased from the page's start: index.html has the bar creep like this until now
const fill = $(".boot-bar div");
fill.style.animation = "none";
const bar = fakeProgress((p) => {
  fill.style.width = `${p * 100}%`;
  $(".boot-panel").setAttribute("aria-valuenow", `${Math.round(p * 100)}`);
}, 0);

let shown = () => {};

export const boot = {
  /** `done` of the `total` things the map waits for are in: fills the bar. */
  progress(done: number, total: number) {
    bar.set(total ? done / total : 0);
  },
  /** Fade the screen out and drop it. */
  done() {
    if (!el.isConnected || "leaving" in el.dataset) return;
    el.dataset.leaving = "";
    bar.stop();
    setTimeout(() => (el.remove(), shown()), matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 500);
  },
  /** Resolves once done() has run its course: nothing but the map shows. */
  gone: new Promise<void>((done) => (shown = done)),
};
