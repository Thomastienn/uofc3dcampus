// Ambient occlusion and idle supersampling on the high level: the scene renders into a target, GTAO reads the depth of that same
// render, and one quad lays colour times occlusion on the canvas, darkening creases and wall-ground joints. Not through a
// composer and OutputPass, so colours stay exact: OutputPass would tone map the sRGB sky and fog that three leaves untouched.
import * as THREE from "three";
import type { Graphics } from "./quality";

/** Layer of what the camera draws but AO and shadows skip: what moves (AO is kept while the camera rests) and small dressing. */
export const NO_AO = 1;

/** Draws the frames: straight to the canvas, and once settings use them through the passes below, which Very low and Low never fetch. */
export function post(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, mobile = false) {
  camera.layers.enable(NO_AO); // a light's shadow camera keeps layer 0 only
  let rich: ReturnType<typeof passes> | undefined, clipped = 0;
  return {
    /** Fetch and make the passes, if g draws with them and they are not in. */
    needs(g: Graphics) {
      if (rich || !(g.lighting || g.motion)) return;
      return Promise.all([import("three/addons/postprocessing/GTAOPass.js"), import("three/addons/postprocessing/Pass.js")]).then((addons) => {
        rich ??= passes(addons, renderer, scene, camera, mobile);
        if (clipped) rich.clip(clipped);
      });
    },
    /** Draw the frame, with AO when `on`; fewer: with fewer pixels. */
    render(on: boolean, fewer = false) {
      if (rich) return rich.render(on, fewer);
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
    },
    clip: (r: number) => ((clipped = r), rich?.clip(r)),
    keep: (lit: boolean, slowable: boolean) => rich?.keep(lit, slowable),
    sent: () => rich?.sent(),
    busy: () => !!rich?.busy(),
    invalidate: () => rich?.invalidate(),
    refine: (on: boolean) => rich?.refine(on),
    fit: () => rich?.fit(),
  };
}

type Addons = [typeof import("three/addons/postprocessing/GTAOPass.js"), typeof import("three/addons/postprocessing/Pass.js")];
function passes([{ GTAOPass }, { FullScreenQuad }]: Addons, renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, mobile: boolean) {
  // GTAO unprojects standard or reversed depth; three falls back to log depth without EXT_clip_control, which GTAO would misread
  const able = !renderer.capabilities.logarithmicDepthBuffer;
  const gl = renderer.getContext() as WebGL2RenderingContext;
  let fence: WebGLSync | null = null;
  // the scene as for the canvas: flagged as an XR target, the one way three tone maps and encodes into a target, with the canvas's MSAA.
  // RGBA8, not the sRGB format three picks: its multisampled buffer would be RGBA8 anyway, and the two must match to resolve
  // shortcut: isXRRenderTarget is three-internal (WebGLPrograms, WebGLTextures); recheck on a three upgrade
  const frame = () => ({
    shot: Object.assign(new THREE.WebGLRenderTarget(1, 1, {
      samples: renderer.getContextAttributes()?.antialias ? 4 : 0, resolveDepthBuffer: false, internalFormat: "RGBA8", colorSpace: THREE.SRGBColorSpace,
    }), { isXRRenderTarget: true }),
    // shot's depth, copied while the scene draws (mark below); the same size and format, as a multisampled copy needs. The colour is a dummy
    depthRT: new THREE.WebGLRenderTarget(1, 1, { format: THREE.RedFormat, depthTexture: new THREE.DepthTexture(1, 1) }),
  });
  // soft: with fewer pixels, for a slow GPU while the camera moves (softMoves.ts). Both stay, so a switch between them allocates nothing
  const full = frame(), soft = frame();
  const SOFT = 0.7; // of the width and height: half the pixels
  const ao = new GTAOPass(scene, camera, 1, 1, { depthTexture: full.depthRT.depthTexture! });
  ao.normalMaterial.dispose();
  // AO is a 0..1 scalar: 8-bit targets use half the VRAM and bandwidth of HalfFloatType with identical visual quality
  ao.gtaoRenderTarget.dispose();
  ao.pdRenderTarget.dispose();
  ao.gtaoRenderTarget = new THREE.WebGLRenderTarget(1, 1, { type: THREE.UnsignedByteType, depthBuffer: false });
  ao.pdRenderTarget = new THREE.WebGLRenderTarget(1, 1, { type: THREE.UnsignedByteType, depthBuffer: false });
  ao.pdMaterial.uniforms.tDiffuse.value = ao.gtaoRenderTarget.texture;
  ao.output = GTAOPass.OUTPUT.Off; // compute the AO only; lay() below multiplies the frame by it
  // metres: a 5 m reach shades wall-ground joints, steps and corners, not whole facades
  ao.updateGtaoMaterial({ radius: 5, thickness: 5, samples: mobile ? 4 : 6 });
  ao.updatePdMaterial({ samples: mobile ? 4 : 6 });
  let aoDirty = true;
  // half CSS resolution (quarter the pixels of full CSS res): bilateral Poisson denoise keeps joints crisp at 4x less cost and VRAM
  const fit = () => {
    const w = Math.max(1, Math.round(innerWidth * 0.5)), h = Math.max(1, Math.round(innerHeight * 0.5));
    ao.setSize(w, h);
    aoDirty = true;
  };
  fit();

  /** A quad of map times the AO, faded by shade; weight: blends it into its target at that weight. */
  const layer = (blend: boolean) => {
    const u = { map: { value: full.shot.texture }, ao: { value: ao.gtaoMap }, shade: { value: 0 }, weight: { value: 1 } };
    const quad = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: u,
      vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: "uniform sampler2D map, ao; uniform float shade, weight; varying vec2 vUv; void main() { gl_FragColor = vec4(texture2D(map, vUv).rgb * mix(vec3(1.0), texture2D(ao, vUv).rgb, shade), weight); }",
      transparent: blend, depthTest: false, depthWrite: false,
    }));
    return { u, quad };
  };
  const show = layer(false), add = layer(true);
  const SHADE = 0.7; // how much of the AO shows

  // Idle supersampling on high: once the view stops changing, frames with the projection jittered under a pixel are averaged
  // into the still frame, smoothing edges, thin lines and shadow and AO edges: each is blended into sum at 1/(n+1), a running mean
  const sum = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false });
  // sub-pixel offsets, sixteenths of a pixel (SSAARenderPass's 8, after the unjittered frame)
  const JITTER = [[0, 0], [1, -3], [-1, 3], [5, 1], [-3, -5], [-5, 5], [-7, -1], [3, 7], [7, -7]];
  let n = 0; // samples averaged since the view last changed
  const size = new THREE.Vector2();
  const proj = new THREE.Matrix4();
  const lastView = new THREE.Matrix4().makeScale(0, 0, 0);
  const lastProj = new THREE.Matrix4().makeScale(0, 0, 0);
  const sameMat = (a: THREE.Matrix4, b: THREE.Matrix4) => {
    const ae = a.elements, be = b.elements;
    for (let i = 0; i < 16; i++) if (Math.abs(ae[i] - be[i]) > 1e-6) return false;
    return true;
  };

  /** Drawn after mark, so AO skips it: the NO_AO layer, cut-out leaves (their many small gaps would grey the crowns), lines and points,
   *  and what is drawn over the scene or leaves no depth. */
  const late = (o: THREE.Object3D, m: THREE.Material) =>
    !(o.layers.mask & 1) || o.userData.cutout || "isLine" in o || "isPoints" in o || !m.depthTest || !m.depthWrite ? 2 : 0;
  type Item = { object: THREE.Object3D; material: THREE.Material; groupOrder: number; renderOrder: number; z: number; id: number };
  const rank = (i: Item) => (i.object === mark ? 1 : late(i.object, i.material));
  /** three's own order of opaque things (WebGLRenderLists painterSortStable), split in two by mark. */
  const split = (a: Item, b: Item) =>
    rank(a) - rank(b) || a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || a.material.id - b.material.id || a.z - b.z || a.id - b.id;
  /** An empty triangle that copies the depth drawn so far, which is AO's: no geometry is drawn twice for it. */
  const mark = new THREE.Mesh(
    new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(9), 3)),
    new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
  );
  mark.name = "aoDepth";
  mark.frustumCulled = false;
  mark.visible = false;
  mark.onBeforeRender = () => {
    // shortcut: the framebuffers' names are three-internal (WebGLTextures); recheck on a three upgrade
    const { state, properties } = renderer;
    const buffers = (t: THREE.WebGLRenderTarget) => properties.get(t) as { __webglFramebuffer: WebGLFramebuffer; __webglMultisampledFramebuffer?: WebGLFramebuffer };
    const { shot, depthRT } = drawn;
    const from = buffers(shot).__webglMultisampledFramebuffer ?? buffers(shot).__webglFramebuffer, { width: w, height: h } = shot;
    state.bindFramebuffer(gl.READ_FRAMEBUFFER, from);
    state.bindFramebuffer(gl.DRAW_FRAMEBUFFER, buffers(depthRT).__webglFramebuffer);
    gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
    state.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
    state.bindFramebuffer(gl.DRAW_FRAMEBUFFER, from);
  };
  scene.add(mark);

  // GTAO reads depth as a perspective camera's: none on the flat 2D map (camera/flat.ts)
  const shaded = () => able && camera.projectionMatrix.elements[11] === -1;

  let drawn = full; // the one the scene last went into
  /** The scene into f's shot, and its AO unless off or it still holds (also between f and the other one, so no switch shows in it). */
  function draw(f: typeof full, withAo: boolean) {
    const { shot, depthRT } = (drawn = f);
    renderer.getDrawingBufferSize(size);
    if (f === soft) size.multiplyScalar(SOFT).round();
    if (shot.width !== size.x || shot.height !== size.y) {
      shot.setSize(size.x, size.y);
      depthRT.setSize(size.x, size.y);
      renderer.initRenderTarget(depthRT);
    }
    if (renderer.shadowMap.needsUpdate) aoDirty = true;
    // static AO cache: while the camera holds still during ambient motion, reuse the last denoised AO buffer at zero cost
    const stale = withAo && (aoDirty || !sameMat(camera.matrixWorldInverse, lastView) || !sameMat(camera.projectionMatrix, lastProj));
    mark.visible = stale;
    renderer.setOpaqueSort(split);
    renderer.setRenderTarget(shot);
    renderer.render(scene, camera);
    renderer.setOpaqueSort(null!); // three's own again, for Ultra
    mark.visible = false;
    if (!stale) return;
    ao.gtaoMaterial.uniforms.tDepth.value = ao.pdMaterial.uniforms.tDepth.value = depthRT.depthTexture;
    ao.render(renderer, null!, null!, 0, false); // output Off reads neither buffer
    lastView.copy(camera.matrixWorldInverse);
    lastProj.copy(camera.projectionMatrix);
    aoDirty = false;
  }
  /** map to the canvas, under the AO by shade. */
  function lay(map: THREE.Texture, shade: number) {
    show.u.map.value = map;
    show.u.shade.value = shade;
    renderer.setRenderTarget(null);
    show.quad.render(renderer);
  }
  return {
    /** Draw the frame, with AO when `on`; fewer: with fewer pixels. */
    render(on: boolean, fewer = false) {
      n = 0;
      const withAo = on && shaded(), f = fewer ? soft : full;
      if (withAo || fewer) return draw(f, withAo), lay(f.shot.texture, withAo ? SHADE : 0);
      if (renderer.shadowMap.needsUpdate) aoDirty = true;
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
    },
    /** Free the targets the settings do not draw into (tens of MB each): those of AO, those of fewer pixels. Drawing makes them again. */
    keep(lit: boolean, slowable: boolean) {
      if (!lit) for (const t of [full.shot, full.depthRT, sum]) t.setSize(1, 1);
      if (!slowable) for (const t of [soft.shot, soft.depthRT]) t.setSize(1, 1);
    },
    /** Note where this frame's work for the GPU ends, for busy(). */
    sent: () => (gl.deleteSync(fence), (fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0))),
    /** The GPU has not finished the last frame sent(). */
    busy: () => !!fence && gl.getSyncParameter(fence, gl.SYNC_STATUS) === gl.UNSIGNALED,
    /** Mark cached AO stale after scene geometry changes without moving the camera. */
    invalidate: () => void (aoDirty = true),
    /** While idle on high: add one jittered sample to the still frame and show the average; nothing once all are in. */
    refine(on: boolean) {
      if (!on || n >= JITTER.length) return;
      renderer.getDrawingBufferSize(size);
      if (sum.width !== size.x || sum.height !== size.y) sum.setSize(size.x, size.y);
      // shift the projection by the offset in NDC (2 per canvas width), and back after
      proj.copy(camera.projectionMatrix);
      const e = camera.projectionMatrix.elements;
      e[8] += (JITTER[n][0] / 16) * (2 / size.x);
      e[9] += (JITTER[n][1] / 16) * (2 / size.y);
      camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
      draw(full, false);
      camera.projectionMatrix.copy(proj);
      camera.projectionMatrixInverse.copy(proj).invert();
      add.u.shade.value = shaded() ? SHADE : 0;
      add.u.weight.value = 1 / ++n;
      renderer.setRenderTarget(sum);
      renderer.autoClear = false;
      add.quad.render(renderer);
      renderer.autoClear = true;
      lay(sum.texture, 0);
    },
    /** Follow the canvas size. */
    fit,
    /** AO only within r of the centre: far off, at grazing angles, the flat land wrongly occludes itself and greys the haze. */
    clip: (r: number) => ((aoDirty = true), ao.setSceneClipBox(new THREE.Box3(new THREE.Vector3(-r, -1e3, -r), new THREE.Vector3(r, 1e3, r)))),
  };
}
