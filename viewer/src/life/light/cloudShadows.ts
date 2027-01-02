// Cloud shadows: light soft patches, a couple hundred metres across over the share of the ground the weather's cloud covers (a
// quarter without it), that take ~15% of the sun's light, on High about half of it: what shows from afar how large the land is. They drift
// with the wind where the scene moves, hold still where it does not, and very low has none.
import * as THREE from "three";
import { buildingsIn } from "../../campus/load";
import { skyClouds } from "../../lighting/clouds";
import type { Stage } from "../../stage";
import { fragDecl, noiseAt, world } from "../glsl";
import { liveWeather, onClock, onSurface, patch } from "../hooks";

const DARK = 0.15, COVER = 0.25, SPEED = 4.3;
const DEEP = 0.55; // High's, under a clear sky: the more of it is cloud, the less the sun it takes from is there. All of it left a quarter without one shadow, flat as a model
const TILE = 800, WIDE = 2600; // m the noise repeats at, and on High: patches as wide as a cloud, not as a lawn
/** Toward the east-north-east: from the west, as Calgary's winds mostly come (the drift's direction stays put, only its speed is the weather's). */
export const FROM_W = new THREE.Vector2(-4, -1.5).normalize();
/** Share of the sun a cloud takes (0 on very low or a clear sky); how far the clouds have drifted, m; the noise band a cloud's edge spans; TILE or WIDE. */
const darkU = { value: 0 }, driftU = { value: new THREE.Vector2() }, edgeU = { value: new THREE.Vector2() }, tileU = { value: TILE };

export function cloudShadows(st: Stage) {
  skyClouds(st, buildingsIn);
  let speed = SPEED, went = 0;
  const set = () => {
    const w = liveWeather(), c = w ? Math.min(0.9, Math.round(w.cloud * 20) / 20) : COVER; // steps of 5%: noiseAt caches each
    const { sky, lighting } = st.graphics(), soft = lighting ? 0.045 : 0.03;
    darkU.value = !sky || c <= 0 ? 0 : lighting ? DARK + (DEEP - DARK) * (1 - c / 0.9) : DARK;
    edgeU.value.set(+noiseAt(Math.max(0, 1 - c - soft)), +noiseAt(Math.min(1, 1 - c + soft)));
    tileU.value = lighting ? WIDE : TILE;
    speed = w ? Math.max(1, (w.wind / 3.6) * 1.5) : SPEED; // clouds ride faster than the wind at 10 m
    st.redraw();
  };
  set();
  st.onLevel(set);
  onClock(set);
  st.animate((_, dt) => void driftU.value.copy(FROM_W).multiplyScalar((went += speed * Math.min(dt, 0.25)))); // dt spans a still spell too
  onSurface((m) => patch(m, "clouds", (s) => {
    world(s);
    Object.assign(s.uniforms, { lifeCloud: darkU, lifeCloudOff: driftU, lifeCloudEdge: edgeU, lifeCloudTile: tileU });
    fragDecl(s, `uniform float lifeCloud, lifeCloudTile;
      uniform vec2 lifeCloudOff, lifeCloudEdge;
      #if NUM_DIR_LIGHTS > 0
        // share of the sun a cloud takes at world point p, sun toward s (world): the noise cast down along the sun,
        // the weather's cover (25% without it)
        float lifeCloudAt(vec3 p, vec3 s) {
          vec2 q = p.xz - s.xz * p.y / max(s.y, 0.2) + lifeCloudOff;
          if (lifeCloudTile > 1000.0) q += 240.0 * (lifeN(q / 530.0).gr - 0.5); // High: ragged as a cloud's edge is, not a blur; it moves the patches, so as much is covered
          return lifeCloud * smoothstep(lifeCloudEdge.x, lifeCloudEdge.y, lifeN(q / lifeCloudTile).r);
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
