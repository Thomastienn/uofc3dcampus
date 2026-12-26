// What the wood and the leaves of a grown tree share in their shaders, picture and shadow alike: how much of the tree is there at its
// distance from the eye.
import { INSTANCE } from "../../../life/glsl.ts";
import { seasonU, SWAY } from "../../../life/nature/trees.ts";
import { GONE, grownU } from "./band.ts";

/** A branch is drawn while its half thickness is over this share of the distance: under a pixel then. Nearer than NEAR m, all are
 *  (both on a tree of its model's size; one twice as large has it at twice the distance). */
const CUT = 0.00015, NEAR = 18;
/** Share of the cards drawn at a distance d: all to FULL m, then fewer and larger, never under LEAST. */
const FULL = 26, FALL = 1.1, LEAST = 0.2;
export const cutAt = (d: number) => (d < NEAR ? 0 : d * CUT);
export const shareAt = (d: number) => Math.min(1, Math.max(LEAST, (FULL / Math.max(d, 1)) ** FALL));

export const VERTEX_DECL = `uniform vec3 grownEye;
uniform float lifeSway, lifeWindT;
varying float vTreeSeed, vGone;`;
/** After the vertex: `size` is the copy's scale, `away` m from the eye. */
const PLACE = `${INSTANCE}
  float size = length(lifeI[0].xyz), away = distance(grownEye, (modelMatrix * lifeI[3]).xyz + vec3(0.0, 2.0, 0.0));
  vGone = ${GONE};`;
export const WOOD_VERTEX = `#include <begin_vertex>
{ ${PLACE}
  // a twig thins to nothing before the next step leaves it out, and one still there is never too thin to see
  float cut = away < ${NEAR.toFixed(1)} * size ? 0.0 : away * ${CUT}, thick = rad * size;
  transformed += normal * rad * (smoothstep(cut, 1.6 * cut + 1e-5, thick * (1.0 - vGone * vGone)) * max(1.0, away * 0.00025 / thick) - 1.0);
  { ${SWAY}
  }
}`;
export const LEAF_VERTEX = `#include <begin_vertex>
{ ${PLACE}
  // over the band to the far crown the cards go one by one
  float share = (1.0 - vGone) * clamp(pow(${FULL.toFixed(1)} / max(away, 1.0), ${FALL}), ${LEAST}, 1.0);
  float there = clamp((share - reach.w) / max(0.12 * share, 1e-4) + step(1.0, share), 0.0, 1.0) * pow(max(share, 0.2), -0.44);
  vec3 arm = reach.xyz * REACH * there;
  // each spray trembles on its twig
  arm += lifeSway * 0.035 * length(arm) * sin(lifeWindT * vec3(3.1, 2.3, 2.7) + position.zxy * 2.0 + leafAt.w * 6.28);
  transformed += arm;
  { ${SWAY}
  }
}`;
export const vertexUniforms = { ...grownU, lifeSway: seasonU.lifeSway, lifeWindT: seasonU.lifeWindT };
