// Where blades may stand round the eye (sward.ts reads it): the ground's fills drawn from straight above, then the buildings and the
// trunks over them. Drawn again when the eye has moved some metres or the ground has changed.
import * as THREE from "three";
import { MAP_KINDS } from "../../../map/ground/osmGround";
import { built, type Look } from "../../../frame/ahead";
import { onYear } from "../../../campus/years/past";
import { mats } from "../../../mesh";
import type { Stage } from "../../../stage";
import { onBuilt, onDressed } from "../../hooks";
import { noiseU } from "../../glsl";
import { satUniforms } from "../../../map/ground/satellite";
import { SAT_GLSL } from "../../../map/ground/satelliteGlsl";
import { SHOWN_GLSL } from "../ground/shown";
import { GROUND_GLSL, toLinear } from "../kinds";

/** Half the picture's side, m; its texels a side; m between the spots it is drawn round, whole texels so that no edge shifts by part of one. */
export const HALF = 50;
const SIZE = 1280, STEP = 10;
/** Layers of what each pass draws. */
const FILLS = 6, OVER = 7, STONES = 8;
const TRUNK = 1.1; // m across, the roots with it
const lin = (hex: number) => [hex >> 16, (hex >> 8) & 255, hex & 255].map((v) => toLinear(v / 255).toFixed(4)).join(", ");

/** r 1 on a lawn, g its height over the box's, b its tone beside plain grass. A pitch has the colour of one whether its turf is real, so
 *  none grows there. The hills have no vertex colours, so black there: grass too, but for where the aerial shows paving. */
const fills = new THREE.ShaderMaterial({
  side: THREE.DoubleSide, vertexColors: true, toneMapped: false, uniforms: { from: { value: 0 }, lifeNoise: noiseU, ...satUniforms },
  vertexShader: `varying vec3 vC; varying float vY; varying vec2 vP; uniform float from;
    void main() { vC = color; vec4 w = modelMatrix * vec4(position, 1.0); vY = w.y - from; vP = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: `varying vec3 vC; varying float vY; varying vec2 vP; uniform sampler2D lifeNoise; vec4 lifeN(vec2 uv) { return texture2D(lifeNoise, uv); }
    ${GROUND_GLSL}${SAT_GLSL}${SHOWN_GLSL}
    void main() {
      float bare = step(dot(vC, vec3(1.0)), 0.001);
      float grown = bare * (cfSatOn > 0.5 ? step(lifeShown(vP, vec3(0.0)).r, 0.001) : 1.0);
      gl_FragColor = vec4(max(grown, lifeIsSoft(vC) * (1.0 - lifeIsTurf(vC)) * step(0.01, distance(vC, vec3(${lin(MAP_KINDS.pitch.color)})))), vY, mix(vC.g / 0.69, 1.0, bare), 0.0);
    }`,
});
fills.defaultAttributeValues.color = [0, 0, 0];
/** The kerbs' stones over the fills: no lawn, but at their own height, so that the turf behind one is not taken for lower than it is. */
const stones = new THREE.ShaderMaterial({
  side: THREE.DoubleSide, toneMapped: false, uniforms: fills.uniforms,
  vertexShader: `varying float vY; uniform float from;
    void main() { vec4 w = modelMatrix * vec4(position, 1.0); vY = w.y - from; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: "varying float vY; void main() { gl_FragColor = vec4(0.0, vY, 1.0, 0.0); }",
});
/** What stands on the ground, into the picture's a alone. */
const over = { depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendEquation: THREE.MaxEquation } as const;
const roofs = new THREE.ShaderMaterial({
  ...over, side: THREE.DoubleSide,
  vertexShader: `#include <common>
    #include <batching_pars_vertex>
    void main() {
      #include <batching_vertex>
      vec4 w = vec4(position, 1.0);
      #ifdef USE_BATCHING
        w = batchingMatrix * w;
      #endif
      gl_Position = projectionMatrix * modelViewMatrix * w;
    }`,
  // under the lowest height there is, so the fills' own channels stay
  fragmentShader: "void main() { gl_FragColor = vec4(-1e3, -1e3, -1e3, 1.0); }",
});
const trunkDots = new THREE.ShaderMaterial({
  ...over,
  vertexShader: `void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_PointSize = ${((TRUNK * SIZE) / (2 * HALF)).toFixed(1)}; }`,
  fragmentShader: "void main() { if (distance(gl_PointCoord, vec2(0.5)) > 0.5) discard; gl_FragColor = vec4(-1e3, -1e3, -1e3, 1.0); }",
});

export function lawnMap(st: Stage) {
  const rt = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter });
  /** x, z of the picture's middle, and the height its g counts from. */
  const box = new THREE.Vector3();
  const down = new THREE.OrthographicCamera(-HALF, HALF, HALF, -HALF, 1, 600);
  down.up.set(0, 0, -1);
  const trunks = new THREE.Points(new THREE.BufferGeometry(), trunkDots), alone = new THREE.Scene().add(trunks);
  trunks.frustumCulled = false;
  trunks.layers.set(OVER);
  let stale = true, parts = 0, aerial: THREE.Texture | undefined;
  const changed = () => void (stale = true);
  onBuilt(changed);
  onYear(changed);
  onDressed((url, [b]) => {
    if (url !== "/models/_trees/batch.glb") return;
    const forest = b as THREE.BatchedMesh, m = new THREE.Matrix4(), at = new Float32Array(3 * forest.instanceCount);
    for (let i = 0; i < forest.instanceCount; i++) forest.getMatrixAt(i, m), at.set([m.elements[12], m.elements[13], m.elements[14]], 3 * i);
    trunks.geometry.dispose();
    trunks.geometry = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(at, 3));
    changed();
  });

  function draw(x: number, y: number, z: number) {
    const { renderer: r, scene, ground } = st, was = { target: r.getRenderTarget(), bg: scene.background, over: scene.overrideMaterial, shadow: r.shadowMap.enabled, clear: r.autoClear };
    if (rt.width !== SIZE) rt.setSize(SIZE, SIZE);
    ground.traverse((o) => {
      if ((o instanceof THREE.Mesh && o.material === mats.ground) || o.name === "hills") o.layers.enable(FILLS);
      if (o.name === "stone") o.layers.enable(STONES);
      if (o instanceof THREE.LOD) o.update(st.camera); // the eye may have come from afar since the last frame: the kerbs near it are still hidden
    });
    for (const o of scene.children) if (o.name === "exterior") o.layers.enable(OVER);
    box.set(x, z, y);
    fills.uniforms.from.value = y;
    down.position.set(x, y + 300, z);
    down.lookAt(x, y, z);
    down.updateMatrixWorld();
    const pass = (s: THREE.Scene, layer: number, m: THREE.Material | null) => (down.layers.set(layer), (s.overrideMaterial = m), r.render(s, down), (r.autoClear = false));
    scene.background = null;
    r.shadowMap.enabled = false;
    r.setRenderTarget(rt);
    r.autoClear = true;
    rt.texture.generateMipmaps = false; // once, after the last pass
    pass(scene, FILLS, fills);
    pass(scene, STONES, stones);
    pass(scene, OVER, roofs);
    rt.texture.generateMipmaps = true;
    pass(alone, OVER, null);
    r.setRenderTarget(was.target);
    (scene.background = was.bg), (scene.overrideMaterial = was.over), (r.shadowMap.enabled = was.shadow), (r.autoClear = was.clear);
  }
  /** Have its shaders built before the first drawing. */
  function ahead() {
    const looks: Look[] = [], dark = Object.assign(new THREE.Scene(), { fog: st.scene.fog }); // the lights are not on the layers below
    st.ground.traverse((o) => o instanceof THREE.Mesh && (o.material === mats.ground ? looks.push([o, fills]) : o.name === "stone" && looks.push([o, stones])));
    for (const o of st.scene.children) if (o.name === "exterior") looks.push([o, roofs]);
    return Promise.all([built({ ...st, scene: dark }, looks, true), built({ ...st, scene: alone }, [[trunks, trunkDots]], true)]);
  }
  return {
    texture: rt.texture, box, ahead,
    /** Give its graphics memory back until the next follow(). */
    free: () => void (rt.width > 1 && (rt.setSize(1, 1), (stale = true))),
    /** Have the picture cover the ground round x, z, y its height there. */
    follow(x: number, y: number, z: number) {
      const mx = Math.round(x / STEP) * STEP, mz = Math.round(z / STEP) * STEP, n = st.ground.children.length; // buildings bring their ground as they load
      if (!stale && parts === n && aerial === satUniforms.cfSatMap.value && box.x === mx && box.y === mz) return;
      (stale = false), (parts = n), (aerial = satUniforms.cfSatMap.value);
      draw(mx, Math.round(y), mz);
    },
  };
}
