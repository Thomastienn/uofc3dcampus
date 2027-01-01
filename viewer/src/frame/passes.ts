// Ambient occlusion and a smooth picture (steady.ts) on the high level: the scene renders into a target, GTAO reads the depth of that same
// render, and one quad lays colour times occlusion on the canvas, darkening creases and wall-ground joints, with contrast set spot by spot (contrast.ts). Not through a
// composer and OutputPass, so colours stay exact: OutputPass would tone map the sRGB sky and fog that three leaves untouched.
import * as THREE from "three";
import { GTAOPass } from "three/addons/postprocessing/GTAOPass.js";
import { FullScreenQuad } from "three/addons/postprocessing/Pass.js";
import { grownU } from "../map/ground/grown/band.ts";
import { closedRoom } from "./closedRoom.ts";
import { u as grade } from "../life/light/grade.ts";
import { wetU } from "../life/nature/ground/wet.ts";
import { frozenU } from "../life/winter/snow.ts";
import { CONTRAST, POWER } from "./contrast.ts";
import { moves, overlays } from "./over.ts";
import { screenMirror } from "./screenMirror.ts";
import { SETTLED, shareOf, STEADY, steady } from "./steady.ts";

import { sunTrace } from "./sunTrace.ts";
/** What post.ts draws through while settings use it; the parameters are post()'s. */
export function passes(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.PerspectiveCamera, mobile: boolean, exact: () => boolean) {
  // GTAO unprojects standard or reversed depth; three falls back to log depth without EXT_clip_control, which GTAO would misread
  const able = !renderer.capabilities.logarithmicDepthBuffer;
  const gl = renderer.getContext() as WebGL2RenderingContext;
  let fence: WebGLSync | null = null;
  // the scene as for the canvas: flagged as an XR target, the one way three tone maps and encodes into a target, with the canvas's MSAA.
  // RGBA8, not the sRGB format three picks: its multisampled buffer would be RGBA8 anyway, and the two must match to resolve
  // shortcut: isXRRenderTarget is three-internal (WebGLPrograms, WebGLTextures); recheck on a three upgrade
  const MIPS = { generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }; // small copies of the picture, for the contrast (SPOTS)
  const depthTarget = () => new THREE.WebGLRenderTarget(1, 1, { format: THREE.RedFormat, depthTexture: new THREE.DepthTexture(1, 1) });
  // plain: for steady.ts, which smooths edges itself and reads the depth of the whole scene
  const frame = (plain = false) => ({
    shot: Object.assign(new THREE.WebGLRenderTarget(1, 1, {
      samples: !plain && renderer.getContextAttributes()?.antialias ? 4 : 0, resolveDepthBuffer: false, depthTexture: plain ? new THREE.DepthTexture(1, 1) : null, internalFormat: "RGBA8", colorSpace: THREE.SRGBColorSpace, ...MIPS,
    }), { isXRRenderTarget: true }),
    // shot's depth, copied while the scene draws (mark below); the same size and format, as a multisampled copy needs. The colour is a dummy
    depthRT: depthTarget(),
    restRT: depthTarget(), // the same with all but what moves about, for steady.ts
  });
  // soft: with fewer pixels, for a slow GPU while the camera moves (softMoves.ts). Both stay, so a switch between them allocates nothing
  const full = frame(), soft = frame(), plain = frame(true), plainSoft = frame(true);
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
  const trace = sunTrace(ao.gtaoMaterial);
  // metres: a 5 m reach shades wall-ground joints, steps and corners, not whole facades. A room is no larger than that: it would go dark
  const REACH = 5, REACH_IN = 0.8;
  let inside = false;
  ao.updateGtaoMaterial({ radius: REACH, thickness: REACH, samples: mobile ? 4 : 6 });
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
    const u = { map: { value: full.shot.texture }, ao: { value: ao.gtaoMap }, around: { value: full.shot.texture }, shade: { value: 0 }, weight: { value: 1 }, contrast: { value: 0 }, dark: grade.cfDark }; // dark: 1 by night
    const quad = new FullScreenQuad(new THREE.ShaderMaterial({
      uniforms: u,
      vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform sampler2D map, ao, around; uniform float shade, weight, contrast, dark; varying vec2 vUv;
        ${CONTRAST}
        void main() {
          vec3 c = textureLod(map, vUv, 0.0).rgb;
          float warm = smoothstep(0.1, 0.35, c.r - c.b); // lit windows, lamps and low sun: light of their own, so corners shade them less
          c *= mix(1.0, texture2D(ao, vUv).r, shade * (1.0 - 0.6 * warm));
          if (contrast > 0.0) {
            // sharper than the smoothing over frames leaves it, least where it is sharp already (AMD's Contrast Adaptive Sharpening)
            ivec2 at = ivec2(gl_FragCoord.xy), last = textureSize(map, 0) - 1;
            vec3 n = texelFetch(map, min(at + ivec2(0, 1), last), 0).rgb, s = texelFetch(map, max(at - ivec2(0, 1), 0), 0).rgb, e = texelFetch(map, min(at + ivec2(1, 0), last), 0).rgb, w = texelFetch(map, max(at - ivec2(1, 0), 0), 0).rgb;
            vec3 lo = min(c, min(min(n, s), min(e, w))), hi = max(c, max(max(n, s), max(e, w)));
            float k = -0.15 * sqrt(clamp(min(lo.g, 1.0 - hi.g) / max(hi.g, 1e-3), 0.0, 1.0));
            c = clamp((c + (n + s + e + w) * k) / (1.0 + 4.0 * k), 0.0, 1.0);
            c = spotContrast(c, around, vUv, contrast);
            // glow: the bright parts of the picture's small copies, which are there already
            float top = log2(float(textureSize(around, 0).y));
            vec3 glow = vec3(0.0);
            for (int i = 0; i < 4; i++) { vec3 g = textureLod(around, vUv, top - 7.5 + float(i) * 1.1).rgb; glow += g * smoothstep(mix(0.55, 0.3, dark), 0.95, dot(g, vec3(0.2126, 0.7152, 0.0722))); }
            c = 1.0 - (1.0 - c) * (1.0 - mix(0.09, 0.3, dark) * glow * vec3(1.1, 1.0, 0.85));
            // film: a deeper toe, shade a little cool and light a little warm, darker corners
            c = 1.0 - (1.0 - c) * (1.0 - vec3(0.85, 0.66, 0.42) * (1.0 - texture2D(ao, vUv).b)); // sunTrace.ts's shafts
            float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
            c *= mix(1.0, l * (3.0 - 2.0 * l), 0.27 * (1.0 - warm)); // on the brightness alone: channel by channel it turned lawns to lime
            c *= mix(vec3(0.97, 1.0, 1.05), vec3(1.01, 1.0, 0.98), max(warm, smoothstep(0.05, 0.35, l)));
            vec2 q = vUv - 0.5;
            c *= 1.0 - 0.1 * smoothstep(0.25, 0.9, dot(q, q) * 1.7);
          }
          gl_FragColor = vec4(c, weight);
        }`,
      transparent: blend, depthTest: false, depthWrite: false,
    }));
    return { u, quad };
  };
  const show = layer(false), add = layer(true);
  const shade = () => (inside ? 0.4 : 0.85); // how much of the AO shows: a room's light map has shaded its edges already

  // Idle supersampling on high: once the view stops changing, frames with the projection jittered under a pixel are averaged
  // into the still frame, smoothing edges, thin lines and shadow and AO edges: each is blended into sum at 1/(n+1), a running mean
  const sum = new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, depthBuffer: false, ...MIPS });
  // sub-pixel offsets, sixteenths of a pixel (SSAARenderPass's 8, after the unjittered frame)
  const JITTER = [[0, 0], [1, -3], [-1, 3], [5, 1], [-3, -5], [-5, 5], [-7, -1], [3, 7], [7, -7]].map(([x, y]) => new THREE.Vector2(x / 16, y / 16));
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
  const rank = (i: Item) => (room.asks(i.object) ? 0.1 : i.object === mark ? 1 : i.object === markRest ? 3 : moves(i.object) ? 4 : late(i.object, i.material) || (room.behind(i.object) ? 0.2 : 0));
  /** three's own order of opaque things (WebGLRenderLists painterSortStable), split by the marks. */
  const split = (a: Item, b: Item) =>
    rank(a) - rank(b) || a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || a.material.id - b.material.id || a.z - b.z || a.id - b.id;
  /** An empty triangle that copies the depth drawn so far: no geometry is drawn twice for it. */
  const marker = (name: string, to: "depthRT" | "restRT") => {
    const m = new THREE.Mesh(
      new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(9), 3)),
      new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }),
    );
    scene.add(Object.assign(m, { name, frustumCulled: false, visible: false, onBeforeRender: () => copyDepth(drawn.shot, drawn[to]) }));
    return m;
  };
  const copyDepth = (shot: THREE.WebGLRenderTarget, into: THREE.WebGLRenderTarget) => {
    // shortcut: the framebuffers' names are three-internal (WebGLTextures); recheck on a three upgrade
    const { state, properties } = renderer;
    const buffers = (t: THREE.WebGLRenderTarget) => properties.get(t) as { __webglFramebuffer: WebGLFramebuffer; __webglMultisampledFramebuffer?: WebGLFramebuffer };
    const from = buffers(shot).__webglMultisampledFramebuffer ?? buffers(shot).__webglFramebuffer, { width: w, height: h } = shot;
    state.bindFramebuffer(gl.READ_FRAMEBUFFER, from);
    state.bindFramebuffer(gl.DRAW_FRAMEBUFFER, buffers(into).__webglFramebuffer);
    gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.DEPTH_BUFFER_BIT, gl.NEAREST);
    state.bindFramebuffer(gl.READ_FRAMEBUFFER, null);
    state.bindFramebuffer(gl.DRAW_FRAMEBUFFER, from);
  };
  const mark = marker("aoDepth", "depthRT"), markRest = marker("restDepth", "restRT");
  const over = overlays(scene), room = closedRoom(renderer, scene, camera);

  // GTAO reads depth as a perspective camera's: none on the flat 2D map (camera/flat.ts)
  const shaded = () => able && camera.projectionMatrix.elements[11] === -1;

  /** m up from where only ponds small on screen mirror it, unless the ground is wet. */
  const AFAR = 60;
  /** Something there may mirror the scene. */
  const waters = () => wetU.lifeSoaked.value > 0 || frozenU.value < 1;
  let drawn = full; // the one the scene last went into
  /** The small copies of a picture are needed. */
  const spotted = () => shaded() && !exact();
  const steadied = steady(renderer), mirror = screenMirror(renderer), NONE = new THREE.Vector2();
  /** The scene into f's shot (apart: but for what is drawn over it), and its AO unless off or it still holds (also between f and the other one, so no switch shows in it),
   *  by a camera shifted by so many of its pixels. */
  function draw(f: typeof full, withAo: boolean, apart = withAo, shift = NONE) {
    const { shot, depthRT, restRT } = (drawn = f), kept = f === plain || f === plainSoft;
    renderer.getDrawingBufferSize(size);
    if (kept) size.multiplyScalar(shareOf(size.x, size.y)).round();
    if (f === soft || f === plainSoft) size.multiplyScalar(SOFT).round();
    if (shot.width !== size.x || shot.height !== size.y) {
      shot.setSize(size.x, size.y);
      depthRT.setSize(size.x, size.y);
      renderer.initRenderTarget(depthRT);
      if (kept) restRT.setSize(size.x, size.y), renderer.initRenderTarget(restRT);
    }
    if (renderer.shadowMap.needsUpdate) aoDirty = true;
    // static AO cache: while the camera holds still during ambient motion, reuse the last denoised AO buffer at zero cost
    const stale = withAo && (aoDirty || !sameMat(camera.matrixWorldInverse, lastView) || !sameMat(camera.projectionMatrix, lastProj));
    if (stale) lastView.copy(camera.matrixWorldInverse), lastProj.copy(camera.projectionMatrix), (aoDirty = false);
    mark.visible = stale || kept; // steady.ts compares the depths in every frame
    markRest.visible = kept;
    // shift the projection by the offset in NDC (2 per picture width), and back after; unchanged.ts goes by the unshifted one
    proj.copy(camera.projectionMatrix);
    const e = camera.projectionMatrix.elements;
    e[8] += shift.x * (2 / size.x);
    e[9] += shift.y * (2 / size.y);
    camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
    camera.userData.unshifted = proj;
    shot.texture.mipmapsAutoUpdate = apart && spotted();
    renderer.setOpaqueSort(split);
    renderer.setRenderTarget(shot);
    room.draw(() => (apart ? over.without(() => renderer.render(scene, camera)) : renderer.render(scene, camera)));
    renderer.setOpaqueSort(null!); // three's own again, for Ultra
    mark.visible = markRest.visible = false;
    if (stale && !inside) {
      const reach = Math.min(30, Math.max(REACH, camera.position.y * 0.05)); // from high up, the shade between whole buildings
      ao.updateGtaoMaterial({ radius: reach, thickness: reach });
    }
    if (stale) {
      const rest = (kept ? restRT : depthRT).depthTexture!; // leaves and all
      ao.gtaoMaterial.uniforms.tDepth.value = depthRT.depthTexture;
      ao.pdMaterial.uniforms.tDepth.value = rest;
      trace(rest, camera, !inside);
      ao.render(renderer, null!, null!, 0, false); // output Off reads neither buffer
    }
    camera.projectionMatrix.copy(proj);
    camera.projectionMatrixInverse.copy(proj).invert();
    delete camera.userData.unshifted;
  }
  /** The next frame of the steady picture (steady.ts). */
  function step(fewer: boolean, news: boolean) {
    const f = fewer ? plainSoft : plain, shift = steadied.next();
    grownU.grownTurn.value = (grownU.grownTurn.value + 0.618034) % 1;
    draw(f, true, true, shift);
    const picture = steadied.add(f.shot, f.depthRT.depthTexture!, f.restRT.depthTexture!, shift, camera, ao.gtaoMap, shade(), news);
    if (inside || !waters()) mirror.forget();
    else mirror.keep(picture, f.shot.depthTexture!, f.shot.width, f.shot.height, camera, !wetU.lifeSoaked.value && camera.position.y > AFAR);
    lay(picture, 0, true, f.shot.texture);
  }
  /** map to the canvas, under the AO by shade; apart: with more contrast (against around), and what was drawn apart over it. */
  function lay(map: THREE.Texture, shade: number, apart: boolean, around = map) {
    show.u.map.value = map;
    show.u.around.value = around;
    show.u.contrast.value = apart && spotted() ? POWER : 0;
    show.u.shade.value = shade;
    renderer.setRenderTarget(null);
    show.quad.render(renderer);
    if (apart) over.draw(renderer, camera);
  }
  return {
    /** Draw the frame, with AO when `on`; fewer: with fewer pixels; news: for more than the scene's own motion. */
    render(on: boolean, fewer = false, news = true) {
      n = 0;
      const withAo = on && shaded(), f = fewer ? soft : full;
      if (STEADY && withAo) return step(fewer, news);
      steadied.reset(false);
      mirror.forget();
      if (withAo || fewer) return draw(f, withAo), lay(f.shot.texture, withAo ? shade() : 0, withAo);
      if (renderer.shadowMap.needsUpdate) aoDirty = true;
      renderer.setRenderTarget(null);
      if (inside) renderer.setOpaqueSort(split);
      room.draw(() => renderer.render(scene, camera));
      renderer.setOpaqueSort(null!);
    },
    /** What a room hid is in view: draw again. */
    opened: () => inside && room.opened(),
    /** Whether the frames to come look round a room or outdoors. */
    indoors(on: boolean) {
      if (on === inside) return;
      inside = on;
      room.indoors(on);
      ao.updateGtaoMaterial({ radius: on ? REACH_IN : REACH, thickness: on ? REACH_IN : REACH });
      aoDirty = true;
    },
    /** Free the targets the settings do not draw into (tens of MB each): those of AO, those of fewer pixels. Drawing makes them again. */
    keep(lit: boolean, slowable: boolean) {
      if (!lit) steadied.reset(true), mirror.free();
      if (!lit) for (const t of [full.shot, full.depthRT, plain.shot, plain.depthRT, plain.restRT, sum]) t.setSize(1, 1);
      if (!slowable) for (const t of [soft.shot, soft.depthRT, plainSoft.shot, plainSoft.depthRT, plainSoft.restRT]) t.setSize(1, 1);
    },
    /** Note where this frame's work for the GPU ends, for busy(). */
    sent: () => (gl.deleteSync(fence), (fence = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0))),
    /** The GPU has not finished the last frame sent(). */
    busy: () => !!fence && gl.getSyncParameter(fence, gl.SYNC_STATUS) === gl.UNSIGNALED,
    /** Mark cached AO stale after scene geometry changes without moving the camera. */
    invalidate: () => void (aoDirty = true),
    /** While idle on high: add one jittered sample to the still frame and show the average; nothing once all are in. */
    refine(on: boolean) {
      if (STEADY && on && shaded()) return n < SETTLED ? (n++, step(false, false)) : undefined;
      if (!on || n >= JITTER.length) return;
      renderer.getDrawingBufferSize(size);
      if (sum.width !== size.x || sum.height !== size.y) sum.setSize(size.x, size.y);
      draw(full, false, shaded(), JITTER[n]);
      add.u.shade.value = shaded() ? shade() : 0;
      add.u.weight.value = 1 / ++n;
      sum.texture.mipmapsAutoUpdate = spotted();
      renderer.setRenderTarget(sum);
      renderer.autoClear = false;
      add.quad.render(renderer);
      renderer.autoClear = true;
      lay(sum.texture, 0, shaded());
    },
    /** Follow the canvas size. */
    fit,
    /** AO only within r of the centre: far off, at grazing angles, the flat land wrongly occludes itself and greys the haze. */
    clip: (r: number) => ((aoDirty = true), ao.setSceneClipBox(new THREE.Box3(new THREE.Vector3(-r, -1e3, -r), new THREE.Vector3(r, 1e3, r)))),
  };
}
