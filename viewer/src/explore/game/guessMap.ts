// The plain map a guess is made on: the ground and the roofs with no names and no sign of where the player is. Once guessed, it shows both
// spots, the line between them and the buildings' codes.
import type { Explorer } from "../explore";
import { ACCENT, northMap, paintTile, WALKER, type NorthMap } from "../minimap";
import type { Point } from "../motion";
import type { Game } from "./live";

type Land = Explorer["land"];

/** `pin`: the guess so far. `spot`: where the round started, once guessed: the map then opens on the two. */
export function guessMap(canvas: HTMLCanvasElement, { campus, grid, samples }: Land, frame: Game["frame"], pin: () => Point | null, spot?: Point): NorthMap {
  const guess = pin(), both = spot && guess;
  const bounds = both ? { x: (spot.x + guess.x) / 2, z: (spot.z + guess.z) / 2,
    width: Math.max(160, Math.abs(spot.x - guess.x) + 90), depth: Math.max(160, Math.abs(spot.z - guess.z) + 90) } : frame;
  const map = northMap(canvas, {
    bounds, span: bounds.width, bare: true,
    paint: (c, view) => paintTile(c, grid, view, samples()),
    spot: () => undefined,
    under(c, { pixel }) {
      if (!both) return;
      const a = pixel(spot.x, spot.z), b = pixel(guess.x, guess.z);
      c.beginPath();
      c.moveTo(a.x, a.z);
      c.lineTo(b.x, b.z);
      c.lineWidth = 3;
      c.strokeStyle = WALKER;
      c.setLineDash([2, 7]);
      c.stroke();
      c.setLineDash([]);
    },
    names({ pixel }, label, reserve) {
      const pins: [at: Point | null | undefined, color: string, name: string][] = [[spot, ACCENT, "You started here"], [pin(), WALKER, "Your guess"]];
      for (const [at, color, name] of pins) {
        const p = at && pixel(at.x, at.z), c = p && reserve(p, 7);
        if (!p) continue;
        if (c) {
          c.beginPath();
          c.arc(p.x, p.z, 7, 0, 2 * Math.PI);
          c.lineWidth = 3;
          c.fillStyle = color;
          c.strokeStyle = "#fff";
          c.stroke();
          c.fill();
        }
        if (both) label(name, { x: p.x, z: p.z - 21 }, { chip: "plain", fill: color, hold: true }) ?? label(name, { x: p.x, z: p.z + 21 }, { chip: "plain", fill: color, hold: true });
      }
      if (both) for (const { id, entry } of campus.buildings()) label(id, pixel(entry.center[0], entry.center[1]), { chip: "plain" });
    },
  });
  return { ...map, draw: () => map.draw(bounds.x, bounds.z, 0, samples()) };
}
