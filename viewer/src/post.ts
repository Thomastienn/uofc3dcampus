// Ambient occlusion on the high level: the scene renders to the canvas as on every level, then GTAO (its own depth and normal
// pass) multiplies its occlusion over it, darkening creases and wall-ground joints. Over the canvas rather than through a
// composer and OutputPass, so colours stay exact: OutputPass would tone map the sRGB sky and fog that three leaves untouched.
import * as THREE from "three";
import { GTAOPass } from "three/addons/postprocessing/GTAOPass.js";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";

export function post(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera) {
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
  return {
    /** Draw the frame, with AO when `on`. */
    render(on: boolean) {
      renderer.render(scene, camera);
      if (!on || !able) return;
      ao.render(renderer, null!, null!, 0, false); // output Off reads neither buffer
      renderer.setRenderTarget(null);
      renderer.autoClear = false; // keep the frame just drawn
      quad.render(renderer);
      renderer.autoClear = true;
    },
    /** Follow the canvas size. */
    fit,
    /** AO only within r of the centre: far off, at grazing angles, the flat land wrongly occludes itself and greys the haze. */
    clip: (r: number) => ao.setSceneClipBox(new THREE.Box3(new THREE.Vector3(-r, -1e3, -r), new THREE.Vector3(r, 1e3, r))),
  };
}
