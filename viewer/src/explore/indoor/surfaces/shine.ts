// High's hard floors: they mirror the ceiling and its lamps, the more the flatter one looks along them.
import * as THREE from "three";
import { patch } from "../../../life/hooks.ts";

/** How much of a mirror each kind of floor is; none: it does not shine. */
const GLOSS: Record<string, number> = { terrazzo: 0.75, vinyl: 0.55, tile: 0.6, poured: 0.5, wood: 0.45 };

/** Let a slab's material shine. No second drawing: the ceiling is flat, `up` metres over the floor, so where the mirrored line of sight
 * meets it is known, and the light map (aoMap, `span` metres wide) says how near a lamp that is. Walls between are not known: it fades with the way. */
export function shine(m: THREE.MeshBasicMaterial, kind: string, up: number, span: number) {
  const gloss = GLOSS[kind];
  if (!gloss) return;
  patch(m, "shine" + kind, (s) => {
    Object.assign(s.uniforms, { cfGloss: { value: gloss }, cfUp: { value: up }, cfSpan: { value: span } });
    s.vertexShader = s.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vCfAt;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvCfAt = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    s.fragmentShader = s.fragmentShader.replace("#include <common>", "#include <common>\nvarying vec3 vCfAt; uniform float cfGloss, cfUp, cfSpan;")
      .replace("#include <opaque_fragment>", `{
        vec3 d = normalize(vCfAt - cameraPosition);
        float down = max(-d.y, 0.02), way = min(cfUp / down, 40.0);
        vec2 hit = vAoMapUv + d.xz * way * vec2(1.0, -1.0) / cfSpan;
        float lamp = smoothstep(0.8, 1.0, texture2D(aoMap, hit).r), fresnel = 0.05 + 0.95 * pow(1.0 - min(down, 1.0), 5.0);
        float share = clamp(cfGloss * fresnel * exp(-way * 0.05), 0.0, 1.0);
        outgoingLight = mix(outgoingLight, vec3(0.62), share) + vec3(1.0, 0.98, 0.94) * lamp * cfGloss * (0.10 + 0.5 * fresnel) * exp(-way * 0.08);
      }
      #include <opaque_fragment>`);
  });
}
