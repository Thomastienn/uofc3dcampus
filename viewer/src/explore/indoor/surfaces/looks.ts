// The rooms of a walked storey that photos show (data/looks.json, made by bake.ts from data/interiors/looks), wall by wall.
import type { Area } from "../../../campus/selection/underTap.ts";
import type { RoomLook, Side, WallLook } from "../../../interior/roomUse/looks.ts";
import type { Face } from "./faces.ts";
import type { Finish } from "./textures/finishes.ts";

/** A floor's photographed rooms by label. */
export type Rooms = Record<string, RoomLook>;
/** How a floor is drawn: by the graphics setting, and by photos of its rooms. */
export interface Style { finish: Finish; rooms: Rooms }
let all: Promise<Record<string, Rooms>> | undefined;
/** Those of one floor. Without the file every room has its building's finishes. */
export const roomsOf = async (floor: string): Promise<Rooms> => (await (all ??= fetch("/looks.json").then((r) => r.json()).catch(() => ({}))))[floor] ?? {};

export const lookOf = (rooms: Rooms, a?: Area): RoomLook | undefined => (a?.label ? rooms[a.label.toUpperCase()] : undefined);

/** Which wall of a room that `faces` its front a face looking along (nx, nz) is on, as seen from the seats. */
export function sideOf({ nx, nz }: Pick<Face, "nx" | "nz">, [fx, fz]: RoomLook["faces"]): Side {
  const ahead = -nx * fx - nz * fz, left = -nx * fz + nz * fx;
  return Math.abs(ahead) >= Math.abs(left) ? (ahead > 0 ? "front" : "back") : left > 0 ? "left" : "right";
}

/** What photos show of the wall `face` is on. */
export function wallOf(rooms: Rooms, face?: Face): WallLook | undefined {
  const look = lookOf(rooms, face?.space);
  return look?.walls && (look.walls[sideOf(face!, look.faces)] ?? look.walls.all);
}

/** The faces without the windows guessed (faces.ts) on walls that photos show whole. */
export const seenWindows = (rooms: Rooms, faces: Face[]): Face[] => faces.map((f) => {
  const look = f.panes.length ? lookOf(rooms, f.space) : undefined;
  return look?.windows && !look.windows.includes(sideOf(f, look.faces)) ? { ...f, panes: [] } : f;
});
