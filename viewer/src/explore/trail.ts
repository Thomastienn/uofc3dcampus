import type { Point } from "./motion";
import type { campusExteriors } from "../campus/exterior";

const ART = ["OLYMPIC_ARCH", "KNA_DINO", "L_STRADDLE", "ROCK_W", "BEAR", "PRAIRIE_CHICKEN", "GARDEN_OF_LEARNING"];
type Artwork = Point & { name: string };

/** Visit in any order. Only count loaded, visible models. Distance is a bearing cue, never a route. */
export function artTrail(exteriors: Pick<ReturnType<typeof campusExteriors>, "visible" | "artworks">) {
  const stops = ART.flatMap((id) => {
    const code = "ART_" + id, art = exteriors.artworks.get(code);
    return art && exteriors.visible(code) ? [art] : [];
  });
  const visited = new Set<Artwork>();
  let goal: Artwork | null = null;
  let found = "", showFor = 0;
  const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.z - b.z);
  function visit(p: Point, dt: number) {
    showFor -= dt;
    for (const a of stops) {
      if (visited.has(a) || distance(p, a) > 6) continue;
      visited.add(a);
      found = a.name;
      showFor = 3;
      goal = null;
    }
    if (!goal) goal = stops.filter((a) => !visited.has(a)).sort((a, b) => distance(a, p) - distance(b, p))[0] ?? null;
    return { goal, count: visited.size, total: stops.length, distance: goal ? Math.round(distance(goal, p)) : 0, found: showFor > 0 ? found : "" };
  }
  return { visit, reset() { visited.clear(); goal = null; showFor = 0; } };
}

export type Progress = ReturnType<ReturnType<typeof artTrail>["visit"]>;
