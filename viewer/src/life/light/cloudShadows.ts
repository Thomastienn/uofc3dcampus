// Cloud shadows: light soft patches, a couple hundred metres across over about a quarter of the ground, that take ~15% of the sun's light.
// They drift with the wind where the scene moves, hold still where it does not, and very low has none.
import * as THREE from "three";
import { LEVELS } from "../../quality";
import type { Stage } from "../../stage";
import { fragDecl, noiseAt, world } from "../glsl";
import { onSurface, patch } from "../hooks";

const DARK = 0.15;
/** Share of the sun a cloud takes (0 on very low); how far the clouds have drifted, m. */
const darkU = { value: 0 }, driftU = { value: new THREE.Vector2() };

export function cloudShadows(st: Stage) {
  const set = () => void (darkU.value = LEVELS[st.level()].scenery ? DARK : 0);
  set();
  st.onLevel(set);
  st.animate((t) => void driftU.value.set(t * -4, t * -1.5)); // ~4 m/s, from the west
  onSurface((m) => patch(m, "clouds", (s) => {
    world(s);
    Object.assign(s.uniforms, { lifeCloud: darkU, lifeCloudOff: driftU });
    fragDecl(s, `uniform float lifeCloud;
      uniform vec2 lifeCloudOff;
      #if NUM_DIR_LIGHTS > 0
        // share of the sun a cloud takes at world point p, sun toward s (world): the noise cast down along the sun, ~800 m tile, 25% cover
        float lifeCloudAt(vec3 p, vec3 s) {
          vec2 q = p.xz - s.xz * p.y / max(s.y, 0.2) + lifeCloudOff;
          return lifeCloud * smoothstep(${noiseAt(0.72)}, ${noiseAt(0.78)}, texture2D(lifeNoise, q / 800.0).r);
        }
        // every directional light passes through the clouds: wraps three's getter, so it chains with any other material edit
        void lifeDirInfo(const in DirectionalLight l, out IncidentLight d) {
          getDirectionalLightInfo(l, d);
          if (lifeCloud > 0.0) d.color *= 1.0 - lifeCloudAt(vLifeW, inverseTransformDirection(l.direction, viewMatrix));
        }
        #define getDirectionalLightInfo lifeDirInfo
      #endif`);
    // look.ts unlit ground (below high): a little darker under a cloud, so those levels show them too
    s.fragmentShader = s.fragmentShader.replace("#ifndef LIT\noutgoingLight = diffuseColor.rgb;", `#ifndef LIT
      outgoingLight = diffuseColor.rgb;
      #if NUM_DIR_LIGHTS > 0
        if (lifeCloud > 0.0) outgoingLight *= 1.0 - 0.5 * lifeCloudAt(vLifeW, inverseTransformDirection(directionalLights[0].direction, viewMatrix));
      #endif`);
  }));
}
