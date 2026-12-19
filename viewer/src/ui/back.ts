// The browser's Back closes what is open. History holds one entry per open layer, so Back always has one to undo and leaves
// the app only from the plain map. The app stays the owner of what is open: it says so with show(), and history follows.

/** What is open, the top layer first: how to close each. Closing one shows the next. */
export type Layers = (() => void)[];

/** The part of `window` this needs, so a test can hand it a fake. */
export interface Page {
  history: Pick<History, "state" | "pushState" | "replaceState" | "go">;
  addEventListener(type: string, f: (e: any) => void, capture?: boolean): void;
}

export function backCloses(page: Page) {
  const { history } = page;
  /** How many layers were open on the entry the browser is on; undefined on an entry made by someone else (a new #cam). */
  const mark = (): number | undefined => history.state?.layers;
  let open: Layers = [], at = mark() ?? 0; // a reload keeps its entry
  /** A go() of ours is on its way: it lands later, as a popstate like the user's own Back. */
  let going = false;
  /** The last step was from one layer to another, not from one #cam to another. */
  let stepped = false;
  if (mark() === undefined) history.replaceState({ layers: 0 }, "");

  function follow() {
    if (going) return;
    while (at < open.length) history.pushState({ layers: ++at }, "");
    if (at > open.length) (going = true), history.go(open.length - at); // closed by its X: no dead Back is left behind
  }
  page.addEventListener("popstate", () => {
    const ours = going, to = mark(), was = at;
    going = false;
    if (to === undefined) history.replaceState({ layers: at }, "");
    else at = to;
    stepped = at !== was;
    if (stepped && !ours && at < open.length) open[0]();
    else follow(); // also sends Forward back: a closed layer cannot be opened again
  });
  // ?dev keeps the view in the hash (camera/link.ts), and an older entry holds an older view: keep the one on screen
  page.addEventListener("hashchange", (e: HashChangeEvent) => {
    if (!stepped) return;
    e.stopImmediatePropagation();
    history.replaceState(history.state, "", e.oldURL);
  }, true);

  return {
    /** Say what is open now, on every change. */
    show(layers: Layers) {
      open = layers;
      follow();
    },
  };
}
