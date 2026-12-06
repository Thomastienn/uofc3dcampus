// Ambient occlusion and idle supersampling on the high level: the scene renders to the canvas as on every level, then GTAO (its own depth and normal
// pass) multiplies its occlusion over it, darkening creases and wall-ground joints. Over the canvas rather than through a
// composer and OutputPass, so colours stay exact: OutputPass would tone map the sRGB sky and fog that three leaves untouched.
import * as THREE from "three";
import { GTAOPass } from "three/addons/postprocessing/GTAOPass.js";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";

/** Layer of what the camera draws but AO and shadows skip: their passes would draw the leaves life/nature/trees.ts drops. */
export const NO_AO = 1;

export function post(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
  camera.layers.enable(NO_AO); // a light's shadow camera keeps layer 0 only
  // GTAO unprojects standard or reversed depth; three falls back to log depth without EXT_clip_control, which GTAO would misread
  const able = !renderer.capabilities.logarithmicDepthBuffer;
  const ao = new GTAOPass(scene, camera);
  ao.output = GTAOPass.OUTPUT.Off; // compute the AO only; the quad below lays it over the canvas
  // as the scene's double-sided meshes (map fills, some exteriors' inward faces): front-only, AO would see what is behind them
  ao.normalMaterial.side = THREE.DoubleSide;
  // normals from depth, not the normal pass: map fills and floor tops have no normal attribute (mesh.ts), which read as fully occluded
  for (const m of [ao.gtaoMaterial, ao.pdMaterial]) (m.defines.NORMAL_VECTOR_TYPE = 0), (m.needsUpdate = true);
  // metres: a 5 m reach shades wall-ground joints, steps and corners, not whole facades
  // 8 samples at CSS-pixel resolution (below): with its depth and normal pass redrawing the scene, AO costs ~+10-20 ms on an iGPU
  ao.updateGtaoMaterial({ radius: 5, thickness: 5, samples: 8 });
  ao.updatePdMaterial({ samples: 8 });
  const blend = ao.blendMaterial; // multiplies the canvas by the AO, faded by intensity
  blend.uniforms.tDiffuse.value = ao.gtaoMap;
  blend.uniforms.intensity.value = 0.7;
  const quad = new FullScreenQuad(blend);
  // one AO texel per CSS pixel: at dpr 2 that is half resolution, unseen; lower, thin fins show stair steps
  const fit = () => ao.setSize(innerWidth, innerHeight);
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

  /** The scene, with AO over it when `on`, into target (null: the canvas). */
  function draw(on: boolean, target: THREE.WebGLRenderTarget | null) {
    renderer.setRenderTarget(target);
    renderer.render(scene, camera);
    // GTAO reads depth as a perspective camera's: none on the flat 2D map (camera/flat.ts)
    if (!on || !able || camera.projectionMatrix.elements[11] !== -1) return;
    camera.layers.disable(NO_AO);
    ao.render(renderer, null!, null!, 0, false); // output Off reads neither buffer
    camera.layers.enable(NO_AO);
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
      draw(true, shot);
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
    clip: (r: number) => ao.setSceneClipBox(new THREE.Box3(new THREE.Vector3(-r, -1e3, -r), new THREE.Vector3(r, 1e3, r))),
  };
}
