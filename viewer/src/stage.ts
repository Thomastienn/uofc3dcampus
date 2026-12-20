// The three.js stage: renderer and label layer, scene, sky, lights, ground and terrain, the camera and its map controls,
// and the on-demand render loop.
import * as THREE from "three";
import { MapControls } from "three/addons/controls/MapControls.js";
import { CSS2DRenderer } from "three/addons/renderers/CSS2DRenderer.js";
import { campusAt, MAIN, type Campuses } from "./campus/sites";
import { tagDeclutter } from "./map/places/declutter";
import { terrain, type TerrainFile } from "./map/ground/terrain";
import { NO_AO, post } from "./post";
import { patch } from "./life/hooks";
import { lightGround, litGround } from "./lighting/look";
import { mats } from "./mesh";
import { AMBIENT_MS, AUTO_KEY, autoPilot, frameSampler, GRAPHICS_KEY, graphicsOf, PRESETS, presetOf, QUALITY_KEY, readAuto, readPhone, readQuality, startLevel, type Graphics, type Level, type Quality } from "./quality";
import { sunShadows } from "./lighting/shadows";
import { bakeSky, cloudySky } from "./lighting/sky";
import { fakeProgress } from "./ui/fakeProgress";
import type { ModelKind } from "./ui/settings/models";
import { ui } from "./ui/store";
import { flatten } from "./camera/flat";
import { photoCity, type World } from "./ultra/city";
import { gpuName } from "./ultra/gpu";

export const phone = readPhone(location.search) ?? matchMedia("(pointer: coarse)").matches;

export type Stage = ReturnType<typeof stage>;

export function stage(app: HTMLElement) {
  // graphics (quality.ts): the resolution caps the framebuffer, as dpr 3 with MSAA costs ~100 MB on a phone
  let quality = readQuality(location.search, localStorage.getItem(QUALITY_KEY), phone);
  const learned = readAuto(localStorage.getItem(AUTO_KEY));
  /** The preset auto is at (the start one for the rest); custom has none, so auto starts from high's if picked later. */
  const first = startLevel(quality, phone, learned);
  let at = first ?? "high";
  let g: Graphics = graphicsOf(quality, first, localStorage.getItem(GRAPHICS_KEY));
  const dprOf = (g: Graphics) => Math.min(devicePixelRatio, g.resolution);
  ui.set({ quality, graphics: g });
  // reversed depth keeps early-Z (log depth writes gl_FragDepth); three uses it when EXT_clip_control exists and keeps log depth otherwise.
  // MSAA is kept below dpr 2, where the extra pixels already smooth edges; powerPreference hints dGPU on high, iGPU on low/verylow
  const powerPreference: WebGLPowerPreference = g.lighting ? "high-performance" : g.motion ? "default" : "low-power";
  const renderer = new THREE.WebGLRenderer({ antialias: g.smooth && dprOf(g) < 2, powerPreference, reversedDepthBuffer: true, logarithmicDepthBuffer: true });
  ui.set({ gpu: gpuName(renderer.getContext()) });
  renderer.setPixelRatio(dprOf(g));
  renderer.setSize(innerWidth, innerHeight);
  // the scene is static, so the sun's shadow map renders only when exteriors load or toggle or the shadow fit moves, not every frame
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  // Neutral keeps colours close to sRGB but stops sunlit faces clipping to white
  renderer.toneMapping = THREE.NeutralToneMapping;
  app.append(renderer.domElement);
  const labels = new CSS2DRenderer();
  labels.setSize(innerWidth, innerHeight);
  labels.domElement.className = "labels";
  app.append(labels.domElement);

  const scene = new THREE.Scene();
  // world matrices are worked out once a frame in run(), not by each of its renders (the frame, AO's depth pass, the labels)
  scene.matrixWorldAutoUpdate = false;
  // sky gradient: blue overhead fading to the haze colour at the horizon; fog uses the same haze colour
  const HAZE = 0xeef1f4;
  const sky = document.createElement("canvas");
  sky.width = 2;
  sky.height = 256;
  const skyCtx = sky.getContext("2d")!;
  const grad = skyCtx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, "#b9d3ec");
  grad.addColorStop(1, "#eef1f4");
  skyCtx.fillStyle = grad;
  skyCtx.fillRect(0, 0, 2, 256);
  const skyTex = new THREE.CanvasTexture(sky);
  skyTex.colorSpace = THREE.SRGBColorSpace;
  // scenery off (very low) keeps the flat gradient; the rest get clouds (setGraphics swaps them)
  const clouds = cloudySky();
  const skyFor = (g: Graphics) => (g.scenery ? clouds : skyTex);
  scene.background = skyFor(g);
  // the gradient also lights everything (diffuse and rough specular); glass and metal on the models reflect bakeSky's sky instead
  const envTex = skyTex.clone();
  envTex.mapping = THREE.EquirectangularReflectionMapping;
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromEquirectangular(envTex).texture;
  pmrem.dispose();
  envTex.dispose();
  scene.environmentIntensity = 0.4; // the hemisphere light already gives the ambient; this mostly adds reflections
  // distances are set from the campus size by fit(); set here so every material compiles with fog
  const fog = new THREE.Fog(HAZE, 1e4, 2e4);
  scene.fog = fog;
  const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 1, 20000);
  // CSS2DRenderer hides tags outside depth -1..1, but the reversed depth projection puts tags behind the camera in -1..0,
  // so the labels render through a copy of the camera with the standard projection
  const labelCamera = new THREE.PerspectiveCamera();
  const frame = post(renderer, scene, camera, phone);
  const controls = new MapControls(camera, labels.domElement);
  controls.maxPolarAngle = Math.PI * 0.47;
  controls.minDistance = 4;
  controls.maxDistance = 4000;
  // warm sun, cool sky fill: lit faces read warm and shaded faces cool, like daylight
  const hemi = new THREE.HemisphereLight(0xe3eefa, 0x8f8a80, 2.2);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xfff1dc, 1.6);
  // ~38 degrees up: longer shadows show building height
  sun.position.set(-300, 280, 200);
  sun.castShadow = true;
  const shadowSize = (g: Graphics) => (g.lighting && !phone ? 1536 : 1024);
  sun.shadow.mapSize.setScalar(shadowSize(g));
  sun.shadow.bias = -0.0005;
  sun.shadow.radius = 2; // soft edges: PCF takes 5 taps whatever the radius, so this is free
  scene.add(sun, sun.target); // the target moves with the shadow fit
  const shadows = sunShadows(renderer, sun, camera, (x, z) => ground3d.y(x, z));
  bakeSky(renderer, sun.position);
  // below high the ground fills are unlit, so a transparent plane above them shows the shadows (the terrain mesh, once loaded)
  // no depth write: a transparent overlay that wrote depth hid the lamp pools under it whenever three sorted it first (camera angle)
  const shadowCatcher = new THREE.Mesh<THREE.BufferGeometry>(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: 0.42, depthWrite: false }));
  shadowCatcher.position.y = 0.03;
  shadowCatcher.receiveShadow = true;
  shadowCatcher.name = "shadow catcher";
  scene.add(shadowCatcher);
  /** Ground heights (data/terrain.json from scripts/fetch_terrain.py, baked to bin/terrain.bin), set by setTerrain; flat until then or without the file. */
  let ground3d = terrain();
  /** Lay the shadow catcher on the terrain, 0.03 m up like the flat one. */
  function catchOnTerrain() {
    const { pos, index } = ground3d.mesh();
    const g = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(pos, 3)).setIndex(index);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    // drop CPU vertex/index copies once uploaded to VRAM (only boundingSphere is read on CPU)
    const release = function (this: THREE.BufferAttribute) { this.array = new Float32Array(0); };
    const posA = g.attributes.position, normA = g.attributes.normal;
    if (posA instanceof THREE.BufferAttribute) posA.onUpload(release);
    if (normA instanceof THREE.BufferAttribute) normA.onUpload(release);
    g.index?.onUpload(function (this: THREE.BufferAttribute) { this.array = new Uint16Array(0); });
    shadowCatcher.geometry.dispose();
    shadowCatcher.geometry = g;
    // the land as a solid surface just under the map fills (lowest at -0.95), so a gap shows the hillside, not what is under it;
    // drawn after fills (renderOrder 5) so Early-Z skips the ~95% covered by campus fills and buildings
    const hills = new THREE.Mesh(g, hillsMat);
    hills.name = "hills"; // life/blades.ts grows grass on it
    hills.receiveShadow = false; // lies at y = -1 under campus fills; outside campus no buildings cast shadows onto it
    hills.position.y = -1;
    hills.renderOrder = 5;
    hills.layers.set(NO_AO); // sits under campus fills and casts no shadow: skip 61k tris in AO depth pass
    ground.add(hills);
    frame.invalidate();
  }

  const ground = new THREE.Group();
  scene.add(ground);
  // base land under the per-building ground patches, so gaps between them don't show the sky.
  // Drawn after buildings, fills and hills at far-plane clip depth so Early-Z skips ~99% of its pixels (even where terrain y < 0)
  // while writing depth to occlude the skyDome behind it. Coloured as unmapped ground, not the haze, so a gap does not look like a hole
  const LAND = 0xd9dfcc;
  const farLand = !renderer.capabilities.logarithmicDepthBuffer;
  const landMat = litGround({ color: LAND, depthWrite: farLand }), hillsMat = litGround({ color: LAND });
  if (farLand) {
    patch(landMat, "landFar", (s) => {
      s.vertexShader = s.vertexShader.replace("#include <project_vertex>", `#include <project_vertex>
        #ifdef USE_REVERSED_DEPTH_BUFFER
          gl_Position.z = 1e-6 * gl_Position.w;
        #else
          gl_Position.z = 0.999999 * gl_Position.w;
        #endif`);
    });
  }
  const land = new THREE.Mesh(new THREE.PlaneGeometry(4e4, 4e4).rotateX(-Math.PI / 2), landMat);
  land.receiveShadow = false; // outer horizon skirt beyond campus shadows
  land.renderOrder = farLand ? 10 : -1;
  land.layers.set(NO_AO); // outer horizon skirt beyond AO clip box: skip in AO depth pass
  ground.add(land);
  /** A group per model kind the Settings switches hide (ui/settings/models.ts): on the ground, hidden with it, but for indoor furniture. */
  const parts = new Map<ModelKind, THREE.Group>();
  const part = (k: ModelKind) => parts.get(k) ?? (parts.set(k, new THREE.Group()), (k === "indoor" ? scene : ground).add(parts.get(k)!), parts.get(k)!);
  /** How a building's exterior shows now (campus/exterior.ts), for Ultra's copy of it. */
  let exterior: World["exterior"] = () => undefined;
  let campuses: Campuses = {};
  const city = photoCity({ renderer, scene, camera, sun, ground, parts, graphics: () => g, exterior: (code) => exterior(code) });
  /** Rich lighting (high) lights the ground (look.ts) in place of the shadow catcher, with a stronger sun against a dimmer sky:
   *  sunlit ground about as bright as the flat colour, shade and shadows deeper. Without it the flat map look stays. */
  function look(high: boolean) {
    lightGround(high);
    shadowCatcher.visible = !high;
    hemi.intensity = high ? 1.1 : 2.2;
    sun.intensity = high ? 3.3 : 1.6;
  }
  look(g.lighting);

  /** Per-frame motion (life/: wind, water, traffic...): while the Moving scenery setting is on, unless reduced motion is;
   *  while any runs, every frame renders, so high's idle supersampling stops. Otherwise the scene holds still at the time it stopped:
   *  each runs with dt 0 before frames that render anyway. t: scene seconds, dt: seconds since the last frame. */
  const motion: ((t: number, dt: number) => void)[] = [];
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const moving = () => g.motion && !still.matches && motion.length > 0;
  let sceneT = 0;
  /** Render on demand: anything that changes the picture sets this; camera moves also come from controls.update(). */
  let dirty = true;
  const redraw = () => (dirty = true);
  /** Calls waiting for the next rendered frame (rendered()). */
  const waiting: (() => void)[] = [];
  /** The camera moved since the last rendered frame: auto quality times only such frames, the map in use. */
  let moved = false;
  // the controls' input handlers call update() themselves, so the loop's update() can miss their moves
  controls.addEventListener("change", () => ((moved = true), redraw()));
  /** Shifts the view so what look() centres lands in the map area the overlay leaves uncovered (setViewOffset also updates the projection). */
  const fitInsets = () => {
    const { top, bottom, left } = ui.get().insets;
    camera.setViewOffset(innerWidth, innerHeight, -left / 2, (bottom - top) / 2, innerWidth, innerHeight);
    redraw();
  };
  let insets = ui.get().insets;
  ui.subscribe(() => insets !== ui.get().insets && ((insets = ui.get().insets), fitInsets()));
  addEventListener("resize", () => {
    camera.aspect = innerWidth / innerHeight;
    fitInsets();
    renderer.setSize(innerWidth, innerHeight);
    frame.fit();
    labels.setSize(innerWidth, innerHeight);
    redraw();
  });

  /** Called on each graphics change but Moving scenery alone (campus/exterior.ts swaps model tiers); a returned promise is that
   *  change's loading, and `progress` (0 to 1) fills the UI's bar. */
  type OnLevel = (l: Level, progress: (share: number) => void) => unknown;
  const levelChanged: OnLevel[] = [];
  /** Graphics changes still loading: auto quality does not sample until they settle. */
  let switches = 0;
  /** The switch bar of the latest change (ui/fakeProgress.ts). */
  let bar: ReturnType<typeof fakeProgress> | undefined;
  /** Switch to graphics `to`: pixel ratio and shadow map size now, MSAA on the next load. `shown`: the UI shows `switching` (a
   *  setting picked in Settings); auto's own steps load in the background. */
  function setGraphics(to: Graphics, shown = false) {
    const only = (Object.keys(to) as (keyof Graphics)[]).filter((k) => to[k] !== g[k]);
    g = to;
    ui.set({ graphics: g });
    if (only.length === 1 && only[0] === "motion") return void redraw();
    look(g.lighting);
    scene.background = skyFor(g);
    switches++;
    bar?.stop();
    const b = (bar = fakeProgress((switching) => shown && ui.set({ switching })));
    Promise.allSettled([g.ultra && loadCity(b.set), ...levelChanged.map((f) => f(g.detail, g.ultra && !city.ready() ? () => {} : b.set))]).then(() => {
      b.stop();
      if (--switches) return;
      sample = frameSampler(); // drop frames timed before the switch
      ui.set({ switching: null });
    });
    renderer.setPixelRatio(dprOf(g));
    sun.shadow.mapSize.setScalar(shadowSize(g));
    sun.shadow.map?.dispose();
    sun.shadow.map = null; // three makes a new one at the new size
    renderer.shadowMap.needsUpdate = true;
    frame.invalidate();
    redraw();
  }
  /** Ultra's city; when it cannot load here, the map stays as it is without it and says so for a while. */
  const loadCity = (progress: (share: number) => void) => city.load(progress).catch((e) => {
    console.error(e);
    pick({ ...g, ultra: false });
    ui.set({ error: `Ultra graphics did not load. ${e instanceof Error ? e.message : e}` });
    setTimeout(() => ui.set({ error: "" }), 10_000);
  });
  /** One or more Graphics settings changed: the preset they match, else Custom, saved as setQuality. */
  function pick(to: Graphics) {
    save((quality = presetOf(to) ?? "custom"), to);
    setGraphics(to, true);
  }
  /** Frame times are sampled only once the campus has loaded (measure()), while the camera moves, and not while a level switch
   *  or a floor plan loads, so load hitches do not step auto. Where auto settles is kept for next time. */
  let measuring = false;
  let sample = frameSampler();
  const pilot = autoPilot();
  function measure(ms: number) {
    const median = sample(ms);
    if (median === null) return;
    const to = quality === "auto" ? pilot(median, at) : null;
    if (to) {
      setGraphics(PRESETS[(at = to)]);
      try {
        localStorage.setItem(AUTO_KEY, to);
      } catch {} // storage blocked: auto just starts over next time
    }
    ui.set({ gfx: `${presetOf(g) ?? "custom"} · ${median.toFixed(1)} ms` });
  }

  /** Keep the setting for next time, unless ?quality= pins it for this visit. */
  function save(q: Quality, custom?: Graphics) {
    ui.set({ quality: q });
    if (new URLSearchParams(location.search).has("quality")) return;
    try {
      localStorage.setItem(QUALITY_KEY, q);
      if (custom) localStorage.setItem(GRAPHICS_KEY, JSON.stringify(custom));
    } catch {} // storage blocked: the setting works, it is just not remembered
  }

  const declutter = tagDeclutter(labels.domElement, phone ? 8 : 0, redraw);

  return {
    renderer, labels, scene, camera, controls,
    /** The lights, fog and sun shadows, for life/light/daylight.ts; HAZE is the daytime fog and horizon colour. */
    sun, hemi, fog, HAZE, aimSun: (d: THREE.Vector3) => shadows.aim(d),
    /** The cloudy sky (sky.ts), which life/light/daylight.ts tints by the time of day on high. */
    clouds,
    /** Run f every frame on levels that move, else before each rendered frame with time held (see motion). */
    animate: (f: (t: number, dt: number) => void) => void motion.push(f),
    /** Map fills, building ground patches and map dressing; hidden with the ground layer. */
    ground,
    /** The group a model kind's meshes go in, so its Settings switch can hide them. */
    part,
    setExterior: (f: World["exterior"]) => void (exterior = f),
    redraw,
    /** Free roaming bypasses MapControls. Include these camera moves in Auto's frame samples. */
    cameraMoved() { moved = true; redraw(); },
    /** Mark cached AO stale after scene visibility changes without moving the camera. */
    invalidateAO: () => frame.invalidate(),
    /** Resolves once the next frame has rendered (asks for one). */
    rendered: () => new Promise<void>((done) => (waiting.push(done), redraw())),
    /** Ground height at x, z. */
    y: (x: number, z: number) => ground3d.y(x, z),
    /** Ground-floor y of a building: measured, else the ground at its centre (buildings past the terrain grid, stations). */
    baseY: (code: string, x: number, z: number) => ground3d.base(code) ?? ground3d.y(x, z),
    setTerrain(heights: TerrainFile | null) {
      ground3d = terrain(heights);
      if (!ground3d.flat) catchOnTerrain();
    },
    /** Sun shadows and fog for the main campus; where each campus is. */
    fit(all: Campuses) {
      campuses = all;
      const span = all[MAIN].r;
      shadows.fit(span * 1.2);
      if (ground3d.flat) shadowCatcher.scale.setScalar(span * 2.4);
      Object.assign(fog, { near: span * 0.8, far: span * 12 });
      frame.clip(span * 2);
    },
    /** The Graphics preset, or Custom (the last custom settings saved): saved, unless ?quality= is in the URL, and applied now. */
    setQuality(q: Quality) {
      const l = startLevel(q, phone);
      save((quality = q));
      if (l) at = l;
      setGraphics(graphicsOf(q, l, localStorage.getItem(GRAPHICS_KEY)), true);
    },
    setGraphics: pick,
    /** The Graphics settings in use. */
    graphics: () => g,
    /** The model detail in use (Graphics detail), and a call on each graphics change. */
    level: (): Level => g.detail,
    onLevel: (f: OnLevel) => void levelChanged.push(f),
    /** Loading is done: start sampling frame times for auto quality, fetch Ultra's city if it starts on, and see if Ultra can be offered. */
    measure: () => {
      measuring = true;
      if (g.ultra) setGraphics(g, true);
      if (!phone) void city.offered().then((ultra) => ui.set({ ultra }));
    },
    /** Start the render loop: `tick` every frame, `prerender` only before frames that render; `probe` wraps each frame
     *  (?dev dev/perf.ts). */
    run(tick: (dt: number) => void, prerender: () => void, probe?: { begin(): void; end(drew: boolean): void }) {
      let lastFrame = performance.now(), lastMotion = lastFrame, rendered = false, wasReal = false;
      // The ground's three shaders take a GPU up to half a second each to build, one after the other, and a frame that needs one
      // stops the page until it is built. So ask for all three here and draw no frame until they are in: the loading screen covers
      // the map, and the page goes on loading meanwhile. Here and not in stage(): life/'s shader edits are all in by now, and they
      // are part of the shader. Each mesh has the attributes of the one it stands for, as those pick the shader too.
      const fills = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(9), 3)).setAttribute("color", new THREE.BufferAttribute(new Float32Array(9), 3));
      let warming = true;
      const warmed = () => (warming = false);
      // all three at once: asked for one after the other, each waited for the page to be free to ask, which cost a software GPU 0.6 s
      void renderer.compileAsync(new THREE.Group().add(new THREE.Mesh(land.geometry, landMat), new THREE.Mesh(land.geometry, hillsMat), new THREE.Mesh(fills, mats.ground)), camera, scene).then(warmed, warmed);
      setTimeout(warmed, 5000); // a driver that never reports them built must not keep the map away
      renderer.setAnimationLoop((now) => {
        probe?.begin();
        const ms = now - lastFrame;
        tick(ms / 1000);
        lastFrame = now;
        if (warming) return void probe?.end(false);
        // Interiors bake contact shading into the floor. Skip outdoor motion, shadow refits
        // and the extra scene pass for ambient occlusion while walking a storey.
        const { explore } = ui.get(), indoor = !!explore?.indoor, eye = explore ? camera.position : controls.target;
        // Ultra's city under the app's scene (ultra/city.ts), with its own contact shading; it is today's main campus only, from outside, and Scenery off is the map alone
        const real = g.ultra && g.scenery && !indoor && ui.get().year === null && city.ready() && campusAt(eye.x, eye.z, campuses) === MAIN;
        if (real !== wasReal) (wasReal = real), frame.invalidate(), redraw();
        shadowCatcher.visible = !g.lighting && !indoor;
        if (!indoor && shadows.frame(now, g.lighting, !g.ultra)) redraw();
        if (indoor) renderer.shadowMap.needsUpdate = false;
        const asked = dirty; // asked: a change beyond the scene's own motion, the only kind that moves a tag on screen
        const live = !indoor && moving(), moves = live && (asked || now - lastMotion >= AMBIENT_MS), dt = now - lastMotion;
        if (moves) {
          sceneT += Math.min(dt, 100) / 1000; // a hidden tab's gap does not jump the scene
          for (const f of motion) f(sceneT, dt / 1000);
          (lastMotion = now), redraw();
        }
        if (!dirty) return void ((rendered = false), real ? city.refine() : live || frame.refine(g.lighting && !indoor), probe?.end(false));
        if (!moves && !indoor) for (const f of motion) f(sceneT, 0);
        // the gap since the last frame times it only if that frame rendered too; shadow redraws and plan renders are skipped
        if (measuring && moved && rendered && !renderer.shadowMap.needsUpdate && !ui.get().loading && !switches) measure(ms);
        rendered = true;
        moved = false;
        dirty = false; // before rendering, so a change made during the render still gets a frame
        prerender();
        scene.updateMatrixWorld();
        if (real) city.draw();
        else frame.render(g.lighting && !indoor);
        // their promises settle after this callback, so after the labels below too
        for (const done of waiting.splice(0)) done();
        // wind, water and traffic move no tag: skip laying out hundreds of them every frame
        if (asked && !ui.get().explore) {
          labelCamera.copy(camera, false).updateProjectionMatrix();
          flatten(labelCamera);
          labels.render(scene, labelCamera);
          declutter();
        }
        probe?.end(true);
      });
    },
  };
}
