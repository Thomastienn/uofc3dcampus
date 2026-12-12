/** Illustrative, editable ceiling plans. A room stores a yaw in radians followed by
 * [east, south, length] in metres per light. See bake/ceiling.ts. */
type Layout = Record<string, [number, ...[number, number, number][]]>;
export type Fixture = { x: number; z: number; length: number; yaw: number };

export function fixtures(layout: Layout): Fixture[] {
  const lights: Fixture[] = [];
  for (const [yaw, ...strip] of Object.values(layout))
    for (const [x, z, length] of strip) lights.push({ x, z, length, yaw });
  return lights;
}

export async function lighting(floor: string): Promise<Fixture[]> {
  try {
    const response = await fetch("/interiors/lighting/" + floor + ".json");
    if (response.ok) return fixtures(await response.json());
  } catch {} // Offline or unmapped floors still have ambient light.
  return [];
}
