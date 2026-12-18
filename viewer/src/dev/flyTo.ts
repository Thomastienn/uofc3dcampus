// ?dev: fly to a moving bus, an animal or the sidewalk plow (B, N, P, or Settings > Dev).
import type * as THREE from "three";
import type { life } from "../life/life";

type Look = (at: THREE.Vector3, size: number, ms?: number) => void;

/** The three fly-to actions; ?dev also binds them to B, N and P. */
export function flyTo({ bus, animal, plow }: ReturnType<typeof life>, look: Look, dev: boolean) {
  /** ?dev: fly to the next bus on the road (B, or Settings > Dev). */
  let busK = 0;
  function nextBus() {
    const p = bus.spot(busK++);
    if (p) look(p, 45, 1200);
    else console.info("No bus on the road: none is on the map right now (?time=12:00 shows simulated ones), or moving cars and buses are off or hidden at this quality.");
  }
  /** ?dev: fly to the next animal out on the lawns (N, or Settings > Dev). */
  let animalK = 0;
  function nextAnimal() {
    const p = animal.spot(animalK++);
    if (p) look(p, 8, 1200);
    else console.info("No animal out: only jackrabbits come out at night or in winter, or Animals is off or hidden at this quality.");
  }
  /** ?dev: fly to the sidewalk plow (P, or Settings > Dev). */
  function goToPlow() {
    const p = plow.spot();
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
