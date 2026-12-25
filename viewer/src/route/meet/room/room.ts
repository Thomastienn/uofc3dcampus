// A meeting's room: one Cloudflare Durable Object per meeting (wrangler.jsonc MEET), which passes on where everyone is while they walk. It keeps
// the latest position of each and no earlier one, and deletes everything 2 hours after it was opened, or once nobody is left in it.
// Under vite the same class runs on roomHere.ts. Never log a message: it holds names and positions.
import type { Limit } from "../../../report/receive.ts";
import { FULL, kindOf, LASTS, MAX_OPEN, MAX_PEOPLE, OVER, readSay, ROOM, type KindId, type Meet, type News, type Say, type Someone } from "./talk.ts";

/** What is used of Cloudflare's sockets, storage and object namespace. */
export interface Socket { send(s: string): void; close(code?: number, reason?: string): void; serializeAttachment(v: unknown): void; deserializeAttachment(): unknown }
export interface Ctx {
  storage: { get<T>(k: string): Promise<T | undefined>; put(k: string, v: unknown): Promise<void>; deleteAll(): Promise<void>; setAlarm(at: number): Promise<void> };
  acceptWebSocket(ws: Socket): void;
  getWebSockets(): Socket[];
  setWebSocketAutoResponse?(pair: unknown): void;
}
export interface Rooms { idFromName(name: string): unknown; get(id: unknown): { fetch(r: Request): Promise<Response> } }
declare const WebSocketPair: new () => { 0: unknown; 1: Socket };
declare const WebSocketRequestResponsePair: new (ask: string, answer: string) => unknown;

/** key: the secret of the person's phone, told to nobody. placed: has been on campus since they joined. */
interface Person extends Someone { key: string; placed: boolean }
interface Kept extends Meet { people: Person[] }

/** ms: positions closer together are dropped, and the room is saved this often while people walk (each save is a row of the day's 100,000). */
const SOON = 900, SAVE = 5000;
/** Messages one phone may send in 10 s: past it, it is cut off. A phone sends one every 3 s at most. */
const FLOOD = 40;

export class MeetRoom {
  private room: Kept | null | undefined;
  private saved = 0;
  private said = new Map<Socket, { from: number; n: number }>();
  private ctx: Ctx;
  constructor(ctx: Ctx) {
    this.ctx = ctx;
    // answered without waking the room
    if (typeof WebSocketRequestResponsePair !== "undefined") ctx.setWebSocketAutoResponse?.(new WebSocketRequestResponsePair("ping", "pong"));
  }

  /** The room, null when there is none; read again after Cloudflare put it to sleep. */
  private async load() {
    if (this.room === undefined) {
      const kept = (await this.ctx.storage.get<Kept>("room")) ?? null;
      this.room ??= kept;
    }
    if (this.room && this.room.until <= Date.now()) await this.end();
    return this.room;
  }
  private save(now = Date.now()) {
    this.saved = now;
    return this.ctx.storage.put("room", this.room);
  }
  private async end() {
    this.room = null;
    for (const ws of this.ctx.getWebSockets()) ws.close(OVER, "over");
    await this.ctx.storage.deleteAll();
  }

  async fetch(req: Request): Promise<Response> {
    const { 0: theirs, 1: ours } = new WebSocketPair();
    this.ctx.acceptWebSocket(ours);
    await this.enter(ours, kindOf(new URL(req.url).searchParams.get("new")));
    return new Response(null, { status: 101, webSocket: theirs } as ResponseInit);
  }
  /** A phone opens the meeting. fresh: it starts one, for this kind of place; else it must be there. */
  async enter(ws: Socket, fresh: KindId | null) {
    let r = await this.load();
    if (!r && fresh) {
      const until = Date.now() + LASTS;
      r = this.room = { kind: fresh, pick: null, hand: false, rev: 0, pickRev: 0, until, people: [] };
      await Promise.all([this.save(), this.ctx.storage.setAlarm(until)]);
    }
    if (!r) return ws.close(OVER, "over");
    if (this.ctx.getWebSockets().length > MAX_OPEN) return ws.close(FULL, "full");
    this.tell();
  }
  alarm() {
    return this.end();
  }

  private who = (ws: Socket) => {
    const key = ws.deserializeAttachment();
    return this.room?.people.find((p) => p.key === key);
  };
  /** The news for everyone but a socket that is `gone`; `said` goes to one of them alone. */
  private tell(gone?: Socket, to?: Socket, said?: News["said"]) {
    if (!this.room) return; // the last one left while this was being saved
    const { people, ...meet } = this.room, open = this.ctx.getWebSockets().filter((s) => s !== gone), now = Date.now();
    const all = people.map(({ n, name, pos, at }): Someone => ({ n, name, pos, at })), watching = open.filter((s) => !this.who(s)).length;
    for (const ws of open) {
      const news: News = { ...meet, now, people: all, you: this.who(ws)?.n ?? null, watching, ...(ws === to && { said }) };
      try { ws.send(JSON.stringify(news)); } catch {} // closing already
    }
  }

  async webSocketMessage(ws: Socket, text: string | ArrayBuffer) {
    if (text === "ping") return ws.send("pong"); // where nothing answers it for the room (roomHere.ts)
    const now = Date.now(), f = this.said.get(ws), count = f && now - f.from < 10_000 ? f : { from: now, n: 0 };
    this.said.set(ws, count);
    if (++count.n > FLOOD) return ws.close(1008, "too many messages");
    const m = readSay(text), r = await this.load();
    if (m && r) await this.hear(ws, m, r, now);
  }
  private async hear(ws: Socket, m: Say, r: Kept, now: number) {
    let p = this.who(ws);
    if (m.t === "in") {
      if (p && p.key !== m.key) return; // one phone, one person
      p = r.people.find((x) => x.key === m.key);
      const same = p?.name === m.name;
      if (!p) {
        const n = Array.from({ length: MAX_PEOPLE }, (_, i) => i + 1).find((i) => !r.people.some((x) => x.n === i));
        if (!n) return this.tell(undefined, ws, "full");
        r.people.push((p = { n, key: m.key, name: "", pos: null, at: now, placed: false }));
      }
      p.name = m.name;
      ws.serializeAttachment(m.key);
      if (!same) await this.save(now);
    }
    if (m.t === "in" || m.t === "at") {
      if (!p || (m.t === "at" && now - p.at < SOON)) return;
      if (m.pos !== undefined) (p.at = now), (p.pos = m.pos);
      // one more to meet: the place is found again, once per person, however often their fix leaves campus and comes back
      const news = !!m.pos && !p.placed;
      if (news) (p.placed = true), r.rev++;
      if (news || now - this.saved >= SAVE) await this.save(now);
    } else if (m.t === "out") {
      const left = r.people.filter((x) => x.key !== m.key), gone = left.length < r.people.length;
      r.people = left; // the place stays: the others may be there already
      if (gone) await this.save();
      return this.tell(undefined, ws, "left");
    } else if (m.t === "kind") {
      if (!p || m.kind === r.kind) return;
      Object.assign(r, { kind: m.kind, pick: null, hand: false, rev: r.rev + 1 });
      await this.save();
    } else {
      // the first phone to have found one for this rev is taken, so all of them show the same
      if (m.hand ? !p : m.rev !== r.rev || r.hand || r.pickRev === r.rev) return;
      Object.assign(r, { pick: m.pick, hand: m.hand, pickRev: r.rev });
      await this.save();
    }
    this.tell();
  }

  async webSocketClose(ws: Socket) {
    this.said.delete(ws);
    const r = await this.load();
    if (!r) return;
    if (!r.people.length && this.ctx.getWebSockets().every((s) => s === ws)) return this.end();
    await this.save();
    this.tell(ws);
  }
  webSocketError(ws: Socket) {
    return this.webSocketClose(ws);
  }
}

const no = (error: string, status: number) => Response.json({ error }, { status });
/** /api/meet/<id> in the Worker (booking/worker.ts): only this site's pages get in. limit: per address, which is counted, never kept. */
export async function openRoom(req: Request, rooms?: Rooms, limit?: Limit): Promise<Response> {
  const url = new URL(req.url), id = ROOM.exec(url.pathname)?.[1];
  if (!id || req.headers.get("Upgrade")?.toLowerCase() !== "websocket") return no("not found", 404);
  if (req.headers.get("Origin") !== url.origin) return no("Meetings only work from this site.", 403);
  if (!rooms) return no("Meetings are not set up.", 503);
  if (limit && !(await limit.limit({ key: req.headers.get("CF-Connecting-IP") ?? "" })).success) return no("Too many tries. Wait a minute.", 429);
  return rooms.get(rooms.idFromName(id)).fetch(req);
}
