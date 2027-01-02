// Flecks of sun in a tree's shade: a real crown lets a tenth or so of the sun through its gaps, as round spots on the ground. A crown of cards
// has too few gaps, and its shade was a solid blob. So its shadow is holed, by where a sunbeam meets the ground: the whole crown has the same
// gap along one beam. Only the shadow's shader knows, so it costs the lit surfaces nothing.
import type * as THREE from "three";

/** Spots of two sizes: this many m apart, and as large at most as this share of that. */
const SPOTS = [[0.27, 0.4], [0.71, 0.36]];

/** Hole the shadow that s, a depth material's shader, casts. */
export function flecks(s: THREE.WebGLProgramParametersWithUniforms) {
  s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec2 vBeam;").replace("#include <project_vertex>", `#include <project_vertex>
  { // the sun looks along its own z; straight down where it is low, or the spots would be stripes
    vec3 at = (mvPosition.xyz - viewMatrix[3].xyz) * mat3(viewMatrix), sun = vec3(viewMatrix[0].z, viewMatrix[1].z, viewMatrix[2].z);
    vBeam = at.xz - at.y * sun.xz / max(sun.y, 0.1);
  }`);
  s.fragmentShader = s.fragmentShader.replace("#include <common>", `#include <common>
  varying vec2 vBeam;
  vec3 beamHash(vec2 c) {
    vec3 p = fract(vec3(c.xyx) * vec3(0.1031, 0.1030, 0.0973));
    p += dot(p, p.yxz + 33.33);
    return fract((p.xxy + p.yzz) * p.zyx);
  }
  bool beamThrough() {
    if (max(fwidth(vBeam.x), fwidth(vBeam.y)) > 0.15) return false; // the wide square's texels are larger than a spot
    // gaps come in groups, where twigs part, and are as ragged as leaves leave them
    vec2 c = vBeam / 1.7, i = floor(c), f = fract(c), q = vBeam + 0.05 * sin(vBeam.yx * 23.0) + 0.09 * sin(vBeam.yx * 7.3 + 1.0);
    f = f * f * (3.0 - 2.0 * f);
    float open = mix(mix(beamHash(i).x, beamHash(i + vec2(1.0, 0.0)).x, f.x), mix(beamHash(i + vec2(0.0, 1.0)).x, beamHash(i + 1.0).x, f.x), f.y);
    open = smoothstep(0.2, 0.9, open);
    vec3 h;
    ${SPOTS.map(([apart, wide]) => `h = beamHash(floor(q / ${apart}));
    if (length(fract(q / ${apart}) - 0.5 + 0.3 * (h.xy - 0.5)) < ${wide} * (open * 1.5 - h.z)) return true;`).join("\n    ")}
    return false;
  }`).replace("#include <map_fragment>", "#include <map_fragment>\nif (beamThrough()) discard;");
}
