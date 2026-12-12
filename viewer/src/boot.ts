import { TIPS } from "./ui/tips";

/** The loading screen in index.html: it paints with the page, so this only fills it in and lifts it. */
const el = document.getElementById("boot")!;
const $ = (s: string) => el.querySelector<HTMLElement>(s)!;
const stage = $("#boot-stage");
const count = $(".boot-count");
const bar = $(".boot-bar");
$(".boot-tip p").textContent = TIPS[Math.floor(Math.random() * TIPS.length)];

export const boot = {
  /** Counts cover building plans. Exterior models then load without a known total. */
  progress(done: number, total: number) {
    if (done === total) {
      stage.textContent = "Loading 3D models";
      count.textContent = "";
      bar.removeAttribute("aria-valuenow");
      return;
    }
    if (!done) {
      stage.textContent = "Loading buildings";
      bar.setAttribute("aria-valuemax", String(total));
    }
    count.textContent = `${done} of ${total}`;
    bar.setAttribute("aria-valuenow", String(done));
    bar.style.setProperty("--progress", `${100 * done / total}%`);
  },
  /** Fade the screen out and drop it. */
  done() {
    if (!el.isConnected || "leaving" in el.dataset) return;
    el.dataset.leaving = "";
    setTimeout(() => el.remove(), matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 220);
  },
};
