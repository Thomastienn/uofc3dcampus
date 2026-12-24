// Types for the app (viewer/src/ultra/), which draws this city.
// shortcut: the code stays plain JavaScript beside its page, with these types by hand; move it into viewer/src as TypeScript if Ultra ships.

/** Time and season. Directions in the city's axes (x east, y north, z up); sunE, skyE, uGiK, uSkyH, uSkyTop are shares of the baked light. */
export interface Light {
  sun: number[]; sunE: number[]; skyE: number[]; uGiK: number[];
  /** The sky low and high, the glow round a low sun, and where the sun itself stands. */
  uSkyH: number[]; uSkyTop: number[]; uGlow: number[]; uDisc: number[];
  /** Share of the sky picture's own sun glare, stars, lit windows, turn of the picture (radians). */
  uDay: number[];
  /** Snow, ice, dry grass, fallen leaves on the ground. */
  uCold: number[];
  /** New snow on the paving 0..1, 0. */
  uNewSnow: number[];
  /** Broadleaf crowns: gold, fallen, newly out. */
  uLeaf: number[];
  /** 1, 0: the app's buildings plain matte white (Building textures off). */
  uPlain: number[];
}
export interface Look extends Light {
  /** Land, trees, cars and the measured buildings; around: those buildings alone; trees: the share drawn. */
  ground: boolean; around: boolean; trees: number; cars: boolean;
  buildings: (code: string) => { visible: boolean; tint?: { r: number; g: number; b: number }; cut?: boolean } | undefined;
  /** Where the cut-open buildings end (viewer/src/campus/plan/cut.ts); drawn: goes up as it changes. */
  cut: { map: { value: unknown }; rect: { value: unknown }; all: { value: number }; drawn: number };
  /** The app's map of its street lamps' light (viewer/src/life/light/lampLight.ts). */
  lamps: { version: number };
  /** The app's map mode uniforms (campus/modes/zoneShader.ts). */
  zones: Record<"cfZone" | "cfZoneMap" | "cfZoneRect" | "cfStops" | "cfStep", { value: unknown }>;
}
export interface City {
  /** Takes on a look; true when the picture changes. */
  dress(look: Look): boolean;
  /** Draws a frame and its depth to the canvas; camera: world, view and projection matrices and position in the city's metres.
   *  enough: once so many frames are averaged and nothing changes, the picture is only shown again. */
  draw(camera: object, mark?: (stage: string | null) => void, enough?: number): void;
  readonly samples: number;
  readonly fromApp: number[];
}
export function lacks(renderer: object): string | null;
export function makeCity(renderer: object, o: { base?: string; packed?: boolean; models?: number; lite?: boolean; draco?: string | { js: string; wasm: string }; progress?: (share: number, file: string) => void }): Promise<City>;
