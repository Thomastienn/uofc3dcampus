import { fakeProgress } from "./ui/fakeProgress";
import { TIPS } from "./ui/tips";

/** The loading screen in index.html: it paints with the page, so this only fills it in and lifts it. */
const el = document.getElementById("boot")!;
const $ = (s: string) => el.querySelector<HTMLElement>(s)!;
$(".boot-tip").textContent = TIPS[Math.floor(Math.random() * TIPS.length)];

// eased from page start, so the wait for the first building already moves the bar
const bar = fakeProgress((p) => {
  $(".boot-bar div").style.width = `${p * 100}%`;
  $(".boot-panel").setAttribute("aria-valuenow", `${Math.round(p * 100)}`);
});

export const boot = {
  /** `done` of `total` buildings in fills the bar. */
  progress(done: number, total: number) {
    bar.set(total ? done / total : 0);
  },
  /** Fade the screen out and drop it. */
  done() {
    if (!el.isConnected || "leaving" in el.dataset) return;
    el.dataset.leaving = "";
    bar.stop();
    setTimeout(() => el.remove(), matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 500);
  },
};
