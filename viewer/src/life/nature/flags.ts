// Flags: the flag baked into flagpole.glb waves, more toward the fly end. Moved in the vertex shader, so no per-copy work.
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
      // the flag (models/_props/props_poles.py flagpole): x 0.03..1.86 off the pole (radius <= 0.12), y 8.95..9.85, flat in z
      s.vertexShader = s.vertexShader
        .replace("#include <common>", "#include <common>\nuniform float lifeFlag, lifeFlagT;")
        .replace("#include <begin_vertex>", `#include <begin_vertex>
          if (lifeFlag > 0.0 && transformed.x > 0.1 && transformed.y > 8.9 && transformed.y < 9.9) {${INSTANCE}
            float u = transformed.x / 1.86, t = lifeFlagT * 5.0 + dot(( modelMatrix * lifeI[ 3 ] ).xz, vec2(0.37, 0.21));
            transformed.z += lifeFlag * u * (0.15 * sin(u * 7.0 - t) + 0.04 * sin(u * 13.0 + transformed.y * 3.0 - t * 1.7));
          }`);
    });
  });
}
