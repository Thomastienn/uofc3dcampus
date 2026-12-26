// ?dev: fly to a moving bus, an animal or the sidewalk plow (B, N, P, or Settings > Dev).
import type * as THREE from "three";
import type { Effects } from "../life/start";

type Look = (at: THREE.Vector3, size: number, ms?: number) => void;

/** The three fly-to actions; ?dev also binds them to B, N and P. `effects`: undefined while the level runs none (life/start.ts). */
export function flyTo(effects: () => Effects | undefined, look: Look, dev: boolean) {
  /** ?dev: fly to the next bus on the road (B, or Settings > Dev). */
  let busK = 0;
  function nextBus() {
    const p = effects()?.bus.spot(busK++);
    if (p) look(p, 45, 1200);
    else console.info("No bus on the road: none run late at night (try ?time=12:00), or moving cars and buses are off or hidden at this quality.");
  }
  /** ?dev: fly to the next animal out on the lawns (N, or Settings > Dev). */
  let animalK = 0;
  function nextAnimal() {
    const p = effects()?.animal.spot(animalK++);
    if (p) look(p, 8, 1200);
    else console.info("No animal out: only jackrabbits come out at night or in winter, or Animals is off or hidden at this quality.");
  }
  /** ?dev: fly to the sidewalk plow (P, or Settings > Dev). */
  function goToPlow() {
    const p = effects()?.plow.spot();
    if (p) look(p, 8, 1200);
    else console.info("No sidewalk plow out: it runs only while snow lies (try ?date=01-20), or moving cars are off or hidden at this quality.");
  }
  if (dev)
    addEventListener("keydown", (e) => {
      if ((e.target as HTMLElement).closest?.("input, select, textarea")) return;
      if (e.code === "KeyB") nextBus();
      if (e.code === "KeyN") nextAnimal();
      if (e.code === "KeyP") goToPlow();
    });
  return { nextBus, nextAnimal, goToPlow };
}
