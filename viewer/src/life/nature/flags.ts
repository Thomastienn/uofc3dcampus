// Flags: the cloths of the flagpole batch ripple in the wind, more toward the fly end. Moved in the vertex shader, so no per-copy work.
import * as THREE from "three";
import type { Stage } from "../../stage";
import { INSTANCE } from "../glsl";
import { onDressed, patch } from "../hooks";

/** Wave on (1 once animated: still where the scene holds still) or off; time, s. */
const waveU = { value: 0 }, timeU = { value: 0 };

export function flags(st: Stage) {
  st.onLevel(() => void (waveU.value = 0));
  st.animate((t) => void ((timeU.value = t), (waveU.value = 1)));
  const done = new WeakSet<THREE.Material>();
  onDressed((url, ims) => {
    const m = ims[0]?.material;
    if (!url.endsWith("/flagpole.glb") || !(m instanceof THREE.Material) || done.has(m)) return;
    done.add(m);
    patch(m, "flags", (s) => {
      Object.assign(s.uniforms, { lifeFlag: waveU, lifeFlagT: timeU });
      // the cloth (models/_props/props_flags.py Cloth): x 0.1..1.8 off the pole, high up; nothing else of a pole is there.
      // Three swells run down the fly, a gust changes their size, and the free end lifts and drops; the normal follows the slope.
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\nuniform float lifeFlag, lifeFlagT;")
        .replace("#include <beginnormal_vertex>", `#include <beginnormal_vertex>
          vec3 lifeCloth = vec3(0.0);
          if (lifeFlag > 0.0 && position.x > 0.1 && position.y > 6.0) {${INSTANCE}
            float u = min((position.x - 0.1) / 1.7, 1.0), p = dot((modelMatrix * lifeI[3]).xz, vec2(0.37, 0.21));
            float t = lifeFlagT * 4.6 + p, gust = 0.75 + 0.25 * sin(lifeFlagT * 0.7 + p * 2.0);
            float a = u * 6.5 - t + position.y * 0.35, b = u * 11.0 - t * 1.6, c = u * 3.0 - t * 0.45;
            lifeCloth = lifeFlag * gust * u * vec3(0.0, 0.07 * sin(c), 0.11 * sin(a) + 0.035 * sin(b) + 0.10 * sin(c));
            float slope = lifeFlag * gust * (u * (0.715 * cos(a) + 0.385 * cos(b) + 0.30 * cos(c)) + 0.11 * sin(a) + 0.035 * sin(b) + 0.10 * sin(c)) / 1.7;
            objectNormal = normalize(objectNormal + vec3(-slope * objectNormal.z, 0.0, 0.0));
          }`)
        .replace("#include <begin_vertex>", "#include <begin_vertex>\n          transformed += lifeCloth;");
    });
  });
}
