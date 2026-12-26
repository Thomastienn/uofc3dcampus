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

/** The first screen in index.html: it paints with the page. This moves its bar, hands its search over to the overlay's, and takes its picture off the map. */
const el = document.getElementById("boot")!, card = el.querySelector<HTMLElement>(".boot-card")!, form = el.querySelector<HTMLFormElement>(".boot-search")!;
const field = form.querySelector("input")!;
card.querySelector(".boot-tip")!.textContent = TIPS[Math.floor(Math.random() * TIPS.length)];

// eased from the page's start: index.html has the bar creep like this until now
const track = card.querySelector<HTMLElement>(".boot-bar")!, fill = track.querySelector("div")!;
fill.style.animation = "none";
const bar = fakeProgress((p) => {
  fill.style.width = `${p * 100}%`;
  track.setAttribute("aria-valuenow", `${Math.round(p * 100)}`);
}, 0);

const page = document.documentElement;
let shown = () => {};

export const boot = {
  /** `done` of the `total` things the map waits for are in: fills the bar. */
  progress(done: number, total: number) {
    bar.set(total ? done / total : 0);
  },
  /** How much of the map's top the search covers, phone layout, before the overlay is up to say so (ui/App.tsx insets). */
  covers: () => (matchMedia("(max-width: 640px)").matches ? Math.max(0, form.getBoundingClientRect().bottom - 12) : 0),
  /** What was typed in the page's own search field so far; nothing once handOver() has run. */
  typed: () => (form.isConnected ? field.value : ""),
  /** The overlay's search bar is drawn in the place of the page's own: it gets the focus and does what was asked for meanwhile. True: Enter was pressed on what is typed. */
  handOver(to: HTMLElement): boolean {
    if (!form.isConnected) return false;
    if (document.activeElement === field) {
      const now = to.querySelector("input")!;
      now.focus({ preventScroll: true });
      now.setSelectionRange(field.selectionStart, field.selectionEnd);
    }
    const asked = form.querySelector<HTMLElement>("[data-asked]"), name = asked?.ariaLabel ?? asked?.textContent.trim();
    form.remove();
    if (asked === field) return !!field.value && field.dataset.asked === field.value;
    if (asked) [...to.querySelectorAll("button")].find((b) => (b.ariaLabel ?? b.textContent.trim()) === name)?.click();
    return false;
  },
  /** The map is drawn: it fades in over the picture, and the card out. */
  done() {
    if (!("loading" in page.dataset)) return;
    delete page.dataset.loading;
    el.dataset.leaving = "";
    bar.stop();
    setTimeout(() => {
      card.remove();
      document.getElementById("poster")?.remove();
      shown();
    }, matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 400);
  },
  /** Resolves once done() has run its course: nothing but the map shows. */
  gone: new Promise<void>((done) => (shown = done)),
};
