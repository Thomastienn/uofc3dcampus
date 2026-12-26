// The materials of an open building's floors: carpet squares in the rooms, large slabs in the halls, small tiles in the washrooms, stairs
// and elevators, drawn from the world position, so they cost no texture; and the shade at the walls' feet.
import * as THREE from "three";
import { needNoise, world } from "../../life/glsl.ts";
import { patch } from "../../life/hooks.ts";

/** m a tile is wide, how much darker its joint is, how much one tile differs from the next, and the grain on it. Each fades out as it nears a pixel. */
const PATTERNS = { room: [0.6, 0.03, 0.05, 0.1], hall: [1.5, 0.16, 0.025, 0.07], wet: [0.3, 0.14, 0.02, 0] };

const plain = () => new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
function tiled(kind: keyof typeof PATTERNS) {
  const m = plain(), [size, joint, vary, grain] = PATTERNS[kind].map((v) => v.toFixed(3));
  patch(m, `floor ${kind}`, (s) => {
    world(s), needNoise();
    s.fragmentShader = s.fragmentShader.replace("#include <color_fragment>", `#include <color_fragment>
{
  vec2 at = vLifeW.xz, px = fwidth(at), c = at / ${size}, d = abs(fract(c - 0.5) - 0.5) * ${size};
  float wide = max(px.x, px.y), near = 1.0 - smoothstep(0.15, 0.5, wide / ${size});
  float k = 1.0 - ${joint} * near * (1.0 - smoothstep(0.012, 0.012 + max(wide, 0.01), min(d.x, d.y)));
  k += ${vary} * near * (fract(sin(dot(floor(c), vec2(12.9898, 78.233))) * 43758.5453) - 0.5) * 2.0;
  k += ${grain} * (lifeN(at / 2.7).r - 0.5 + (lifeN(at / 0.61).g - 0.5) * (1.0 - smoothstep(0.02, 0.15, wide)));
  diffuseColor.rgb *= k;
}`);
  });
  return m;
}

export const floorMats = {
  room: tiled("room"), hall: tiled("hall"), wet: tiled("wet"),
  top: plain(),
  shade: new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, forceSinglePass: true, depthWrite: false,
    blending: THREE.MultiplyBlending, premultipliedAlpha: true, toneMapped: false }),
};
