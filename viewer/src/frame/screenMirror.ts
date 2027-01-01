// The last frame's picture as wet ground and water read it (screenSeen.ts): light, half as wide and high, with mips and the distance in alpha.
import * as THREE from "three";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { u as grade } from "../life/light/grade.ts";
import { none, screenU } from "./screenSeen.ts";

const fragmentShader = `
uniform sampler2D map;
uniform highp sampler2D depth;
uniform float dark; // 1 by night: what is white then is a lamp
uniform vec2 lens; // of the projection: distance = lens.y / (depth + lens.x), depth reversed
varying vec2 vUv;
void main() {
  vec3 c = clamp(texture2D(map, vUv).rgb, 0.0, 1.0);
  float d = texelFetch(depth, ivec2(vUv * vec2(textureSize(depth, 0))), 0).r, top = max(c.r, max(c.g, c.b));
  // the film (light/film.ts) holds lamps at white: they are many times that
  gl_FragColor = vec4(pow(c, vec3(2.2)) * (0.9 + 1.4 * top * top + vec3(18.0, 12.6, 7.4) * smoothstep(0.8, 1.0, top) * dark), min(lens.y / max(d + lens.x, 1e-6), 6e4));
}`;

export function screenMirror(renderer: THREE.WebGLRenderer) {
  const target = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
  const u = { dark: grade.cfDark, map: { value: null as THREE.Texture | null }, depth: { value: null as THREE.Texture | null }, lens: { value: new THREE.Vector2() } };
  const quad = new FullScreenQuad(new THREE.ShaderMaterial({
    uniforms: u, fragmentShader, depthTest: false, depthWrite: false, blending: THREE.NoBlending,
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
  }));
  let turn = 0;
  return {
    /** Keep picture, drawn by camera with this depth, for the next frame; small: a quarter as wide and high, for ponds seen from afar. */
    keep(picture: THREE.Texture, depth: THREE.Texture, w: number, h: number, camera: THREE.PerspectiveCamera, small: boolean) {
      const part = small ? 4 : 2, W = Math.ceil(w / part), H = Math.ceil(h / part), e = camera.projectionMatrix.elements;
      if (target.width !== W || target.height !== H) target.setSize(W, H);
      u.map.value = picture;
      u.depth.value = depth;
      u.lens.value.set(e[10], e[14]);
      screenU.cfScreen.value = none; // no material may hold the target it is drawn into
      renderer.setRenderTarget(target);
      quad.render(renderer);
      screenU.cfScreen.value = target.texture;
      screenU.cfScreenAt.value.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      screenU.cfScreenOn.value = 1 + (turn = (turn + 1) % 16);
    },
    /** There is no last frame. */
    forget: () => void (screenU.cfScreenOn.value = 0),
    /** Nor room for one, until it is kept again. */
    free: () => void ((screenU.cfScreenOn.value = 0), target.setSize(1, 1)),
  };
}
