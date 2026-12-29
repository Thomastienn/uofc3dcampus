// Which floor each building of a route shows on the 2D map, where a roof would hide the way through it.

/** Building -> the floor the route next uses there from path node i on, or used last once it is through. `floors`: the floor of each path node;
 *  `buildingOf`: its building, undefined outdoors. */
export function routeFloors(floors: string[], i: number, buildingOf: (floorId: string) => string | undefined): Map<string, string> {
  const at = new Map<string, string>();
  for (const f of [...floors.slice(i), ...floors.slice(0, i).reverse()]) {
    const b = buildingOf(f);
    if (b && !at.has(b)) at.set(b, f);
  }
  return at;
}
