// A meeting's room in this process instead of at Cloudflare: for vite (vite.config.ts) and the tests. Gone when the process ends.
import { MeetRoom, type Ctx, type Socket } from "./room.ts";

const rooms = new Map<string, ReturnType<typeof roomHere>>();
/** The room of a meeting's id, made when first asked for. */
export const roomOf = (id: string) => rooms.get(id) ?? rooms.set(id, roomHere()).get(id)!;

export function roomHere() {
  const kept = new Map<string, string>(), open = new Set<Socket>();
  const ctx: Ctx = {
    storage: {
      get: async <T,>(k: string) => (kept.has(k) ? (JSON.parse(kept.get(k)!) as T) : undefined),
      put: async (k, v) => void kept.set(k, JSON.stringify(v)),
      deleteAll: async () => kept.clear(),
      setAlarm: async (at) => void (setTimeout(() => room.alarm(), at - Date.now()) as { unref?(): void }).unref?.(),
    },
    acceptWebSocket: (ws) => void open.add(ws),
    getWebSockets: () => [...open],
  };
  let room = new MeetRoom(ctx);
  return {
    kept,
    /** Cloudflare drops a quiet room from memory and makes it again from what it kept. */
    sleep: () => void (room = new MeetRoom(ctx)),
    get room() { return room; },
    enter: (ws: Socket, fresh: Parameters<MeetRoom["enter"]>[1]) => (open.add(ws), room.enter(ws, fresh)),
    leave: (ws: Socket) => (open.delete(ws), room.webSocketClose(ws)),
  };
}
