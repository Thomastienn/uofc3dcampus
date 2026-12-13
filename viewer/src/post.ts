// Ambient occlusion and idle supersampling on the high level: the scene renders to the canvas as on every level, then GTAO (its own depth and normal
// pass) multiplies its occlusion over it, darkening creases and wall-ground joints. Over the canvas rather than through a
// composer and OutputPass, so colours stay exact: OutputPass would tone map the sRGB sky and fog that three leaves untouched.
import * as THREE from "three";
import { GTAOPass } from "three/addons/postprocessing/GTAOPass.js";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";

/** Layer of what the camera draws but AO and shadows skip: their passes would draw the leaves life/nature/trees.ts drops. */
export const NO_AO = 1;

export function post(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, mobile = false) {
  camera.layers.enable(NO_AO); // a light's shadow camera keeps layer 0 only
  // GTAO unprojects standard or reversed depth; three falls back to log depth without EXT_clip_control, which GTAO would misread
  const able = !renderer.capabilities.logarithmicDepthBuffer;
  // depth-only pre-pass into a half-CSS-res target with a 1-byte R8 dummy colour buffer and DEPTH_COMPONENT24 depth texture;
  // passing depthTexture with no normalTexture skips GTAOPass's HalfFloat normalRenderTarget and sets NORMAL_VECTOR_TYPE = 0
  const depthTex = new THREE.DepthTexture(1, 1);
  const depthRT = new THREE.WebGLRenderTarget(1, 1, {
    minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter,
    type: THREE.UnsignedByteType, format: THREE.RedFormat, depthTexture: depthTex,
  });
  const depthMat = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide });
  const ao = new GTAOPass(scene, camera, 1, 1, { depthTexture: depthTex });
  ao.normalMaterial.dispose();
  // AO is a 0..1 scalar: 8-bit targets use half the VRAM and bandwidth of HalfFloatType with identical visual quality
  ao.gtaoRenderTarget.dispose();
  ao.pdRenderTarget.dispose();
  ao.gtaoRenderTarget = new THREE.WebGLRenderTarget(1, 1, { type: THREE.UnsignedByteType, depthBuffer: false });
  ao.pdRenderTarget = new THREE.WebGLRenderTarget(1, 1, { type: THREE.UnsignedByteType, depthBuffer: false });
  ao.pdMaterial.uniforms.tDiffuse.value = ao.gtaoRenderTarget.texture;
  ao.output = GTAOPass.OUTPUT.Off; // compute the AO only; the quad below lays it over the canvas
  // metres: a 5 m reach shades wall-ground joints, steps and corners, not whole facades
  ao.updateGtaoMaterial({ radius: 5, thickness: 5, samples: mobile ? 4 : 6 });
  ao.updatePdMaterial({ samples: mobile ? 4 : 6 });
  const blend = ao.blendMaterial; // multiplies the canvas by the AO, faded by intensity
  blend.uniforms.tDiffuse.value = ao.gtaoMap;
  blend.uniforms.intensity.value = 0.7;
  const quad = new FullScreenQuad(blend);
  let aoDirty = true;
  // half CSS resolution (quarter the pixels of full CSS res): bilateral Poisson denoise keeps joints crisp at 4x less cost and VRAM
  const fit = () => {
    const w = Math.max(1, Math.round(innerWidth * 0.5)), h = Math.max(1, Math.round(innerHeight * 0.5));
    depthRT.setSize(w, h);
    ao.setSize(w, h);
    aoDirty = true;
  };
  fit();

  // Idle supersampling on high: once the view stops changing, frames with the projection jittered under a pixel are averaged
  // into the still frame, smoothing edges, thin lines and shadow and AO edges. Each renders into `shot` flagged as an XR
  // target, the one way three tone maps and encodes into a target as for the canvas, so the average matches the live frame.
  // shortcut: isXRRenderTarget is three-internal (WebGLPrograms, WebGLTextures); recheck on a three upgrade
  // no MSAA on shot: three's multisampled resolve fails for an XR-flagged target (GL INVALID_OPERATION, black frame); the jitter smooths edges anyway
  const shot = Object.assign(new THREE.WebGLRenderTarget(1, 1), { isXRRenderTarget: true });
  shot.texture.colorSpace = THREE.SRGBColorSpace;
  const sum = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
  const copy = (weight: boolean) => new THREE.ShaderMaterial({
    uniforms: { map: { value: null }, weight: { value: 1 } },
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform sampler2D map; uniform float weight; varying vec2 vUv; void main() { gl_FragColor = vec4(texture2D(map, vUv).rgb, weight); }",
    transparent: weight, depthTest: false, depthWrite: false,
  });
  const addMat = copy(true); // blends shot into sum at 1/(n+1): a running mean
  const showMat = copy(false);
  addMat.uniforms.map.value = shot.texture;
  showMat.uniforms.map.value = sum.texture;
  const add = new FullScreenQuad(addMat), show = new FullScreenQuad(showMat);
  // sub-pixel offsets, sixteenths of a pixel (SSAARenderPass's 8, after the unjittered frame)
  const JITTER = [[0, 0], [1, -3], [-1, 3], [5, 1], [-3, -5], [-5, 5], [-7, -1], [3, 7], [7, -7]];
  let n = 0; // samples averaged since the view last changed
  const size = new THREE.Vector2();
  const proj = new THREE.Matrix4();
  const lastView = new THREE.Matrix4().makeScale(0, 0, 0);
  const lastProj = new THREE.Matrix4().makeScale(0, 0, 0);
  const hidden: THREE.Object3D[] = [];
  const sameMat = (a: THREE.Matrix4, b: THREE.Matrix4) => {
    const ae = a.elements, be = b.elements;
    for (let i = 0; i < 16; i++) if (Math.abs(ae[i] - be[i]) > 1e-6) return false;
    return true;
  };

  /** Depth-only pre-pass for AO: skips Points/Lines (they would poke holes in depth) and cut-out leaves (whole cards here), and writes zero colour bytes. */
  const stack: THREE.Object3D[] = [];
  function renderDepth() {
    stack.push(scene);
    while (stack.length) {
      const o = stack.pop()!;
      if (!o.visible) continue;
      if (("isPoints" in o && o.isPoints) || ("isLine" in o && o.isLine) || o.userData.cutout) (o.visible = false), hidden.push(o);
      else for (let i = 0; i < o.children.length; i++) stack.push(o.children[i]);
    }
    const prevAuto = renderer.autoClear;
    renderer.setRenderTarget(depthRT);
    renderer.autoClear = false;
    renderer.clearDepth();
    scene.overrideMaterial = depthMat;
    renderer.render(scene, camera);
    scene.overrideMaterial = null;
    renderer.autoClear = prevAuto;
    for (let i = 0; i < hidden.length; i++) hidden[i].visible = true;
    hidden.length = 0;
  }

  /** The scene, with AO over it when `on`, into target (null: the canvas). */
  function draw(on: boolean, target: THREE.WebGLRenderTarget | null, reuseAo = false) {
    if (renderer.shadowMap.needsUpdate) aoDirty = true;
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    // GTAO reads depth as a perspective camera's: none on the flat 2D map (camera/flat.ts)
    if (!on || !able || camera.projectionMatrix.elements[11] !== -1) return;
    // static AO cache: while the camera holds still during ambient motion, reuse the last denoised AO buffer at zero cost
    if (!reuseAo && (aoDirty || !sameMat(camera.matrixWorldInverse, lastView) || !sameMat(camera.projectionMatrix, lastProj))) {
      camera.layers.disable(NO_AO);
      renderDepth();
      ao.render(renderer, null!, null!, 0, false); // output Off reads neither buffer
      camera.layers.enable(NO_AO);
      lastView.copy(camera.matrixWorldInverse);
      lastProj.copy(camera.projectionMatrix);
      aoDirty = false;
    }
    renderer.setRenderTarget(target);
    renderer.autoClear = false; // keep the frame just drawn
    quad.render(renderer);
    renderer.autoClear = true;
  }
  return {
    /** Draw the frame, with AO when `on`. */
    render(on: boolean) {
      n = 0;
      draw(on, null);
    },
    /** Mark cached AO stale after scene geometry changes without moving the camera. */
    invalidate: () => void (aoDirty = true),
    /** While idle on high: add one jittered sample to the still frame and show the average; nothing once all are in. */
    refine(on: boolean) {
      if (!on || n >= JITTER.length) return;
      renderer.getDrawingBufferSize(size);
      if (shot.width !== size.x || shot.height !== size.y) shot.setSize(size.x, size.y), sum.setSize(size.x, size.y);
      // shift the projection by the offset in NDC (2 per canvas width), and back after
      proj.copy(camera.projectionMatrix);
      const e = camera.projectionMatrix.elements;
      e[8] += (JITTER[n][0] / 16) * (2 / size.x);
      e[9] += (JITTER[n][1] / 16) * (2 / size.y);
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      draw(true, shot, true);
      camera.projectionMatrix.copy(proj);
      camera.projectionMatrixInverse.copy(proj).invert();
      addMat.uniforms.weight.value = 1 / ++n;
      renderer.setRenderTarget(sum);
      renderer.autoClear = false;
      add.render(renderer);
      renderer.autoClear = true;
      renderer.setRenderTarget(null);
      show.render(renderer);
    },
    /** Follow the canvas size. */
    fit,
    /** AO only within r of the centre: far off, at grazing angles, the flat land wrongly occludes itself and greys the haze. */
    clip: (r: number) => ((aoDirty = true), ao.setSceneClipBox(new THREE.Box3(new THREE.Vector3(-r, -1e3, -r), new THREE.Vector3(r, 1e3, r)))),
  };
}
