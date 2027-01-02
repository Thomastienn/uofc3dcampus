// Where a grown tree gives way to the far crown (instancing/foliage.ts), for the shaders of both (glsl.ts here, life/nature/trees.ts).
import { Vector3 } from "three";

/** m from the eye: where the grown tree starts to go, and where the far crown is all there is. */
export const BAND = [118, 146] as const;
/** A copy smaller than this (the bushes, a few young trees) counts as farther off, by as much as it is smaller, for how many of its
 *  leaves are drawn and where its far crown takes over: a planting bed has a hundred bushes near the eye. Its twigs stay: in winter they are all there is. */
export const SMALL = 0.5;
/** m from the eye of a copy whose matrix is lifeI, and what it counts as (near.ts does the same sums). */
export const AWAY = "distance(grownEye, (modelMatrix * lifeI[3]).xyz + vec3(0.0, 2.0, 0.0))", COUNTS = `(${AWAY} / min(1.0, length(lifeI[1].xyz) / ${SMALL}))`;
/** The eye in the world, in the shadow's pass too; the dither's turn, another each frame (frame/passes.ts); 1 once the grown trees stand (plant.ts): till then the far crowns are all there is. */
export const grownU = { grownEye: { value: new Vector3() }, grownTurn: { value: 0 }, grownIn: { value: 0 } };
/** Share of the way over that band, for a copy whose matrix is lifeI (life/glsl.ts INSTANCE). */
export const GONE = `clamp((${COUNTS} - ${BAND[0].toFixed(1)}) / ${(BAND[1] - BAND[0]).toFixed(1)}, 0.0, 1.0)`;
/** 0..1 by screen pixel, spread evenly (Jimenez), and over the frames that frame/steady.ts adds up. */
export const DITHER = `
uniform float grownTurn;
float grownDither() { return fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))) + grownTurn); }`;
