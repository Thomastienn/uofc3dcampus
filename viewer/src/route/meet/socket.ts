// The open line between this phone and a meeting's room: dialled again when it drops, at once when the user comes back to the page.
import { FULL, OVER, type KindId, type News, type Say } from "./talk.ts";

/** ms: a line with nothing said for QUIET is asked for a sign of life, and one that gave none for DEAD is dialled again. */
const TICK = 5000, QUIET = 20_000, DEAD = 45_000, LONGEST = 15_000;

export interface Line { send(m: Say): void; close(): void }
/** fresh: the kind of place of a meeting this phone starts, until its room has answered. over: the room's last word (talk.ts OVER, FULL). */
export function line(id: string, fresh: KindId | null, on: { open(): void; news(n: News): void; lost(): void; over(code: number): void }): Line {
  let ws: WebSocket | null = null, tries = 0, again: ReturnType<typeof setTimeout> | undefined, heard = 0, spoke = 0;
  const open = () => ws?.readyState === 1;
  function dial() {
    clearTimeout(again);
    const w = (ws = new WebSocket(`${location.origin.replace(/^http/, "ws")}/api/meet/${id}${fresh ? `?new=${fresh}` : ""}`));
    heard = Date.now();
    w.onopen = () => w === ws && on.open();
    w.onmessage = ({ data }) => {
      if (w !== ws) return;
      (heard = Date.now()), (tries = 0);
      if (data === "pong") return;
      fresh = null;
      on.news(JSON.parse(data as string) as News);
    };
    w.onclose = ({ code }) => {
      if (w !== ws) return;
      if (code === OVER || code === FULL) return close(), on.over(code);
      drop();
    };
  }
  function drop() {
    const w = ws;
    ws = null;
    w?.close();
    on.lost();
    again = setTimeout(dial, Math.min(LONGEST, 1000 * 2 ** tries++));
  }
  function send(text: string) {
    if (!open()) return;
    ws!.send(text);
    spoke = Date.now();
  }
  function check() {
    const now = Date.now();
    if (ws && now - heard > DEAD) drop();
    else if (open() && now - spoke >= QUIET) send("ping");
  }
  /** Back on the page, or online again: no waiting for the next try. */
  function back() {
    if (document.hidden) return;
    check();
    if (!ws) (tries = 0), dial();
  }
  const timer = setInterval(check, TICK);
  function close() {
    const w = ws;
    ws = null;
    clearTimeout(again);
    clearInterval(timer);
    document.removeEventListener("visibilitychange", back);
    removeEventListener("online", back);
    w?.close();
  }
  document.addEventListener("visibilitychange", back);
  addEventListener("online", back);
  dial();
  return { send: (m) => send(JSON.stringify(m)), close };
}
