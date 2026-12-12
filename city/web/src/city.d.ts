// Types for the app (viewer/src/ultra.ts), which draws this city.
// shortcut: the code stays plain JavaScript beside its page, with these types by hand; move it into viewer/src as TypeScript if Ultra ships.
export interface City {
  /** Draws a frame to the canvas; camera: world, view and projection matrices and position in the city's metres. */
  draw(camera: object): void;
  readonly samples: number;
  readonly fromApp: number[];
}
export function lacks(renderer: object): string | null;
export function makeCity(renderer: object, o: { base?: string; models?: number; lite?: boolean; draco?: string | { js: string; wasm: string }; progress?: (share: number, file: string) => void }): Promise<City>;
