// The three.js stage: renderer and label layer, scene, sky, lights, ground (lighting/land.ts) and terrain, the camera and its map
// controls, and the on-demand render loop. The graphics settings it runs with are ui/settings/graphics.ts.
import * as THREE from "three";
import { MapControls } from "three/addons/controls/MapControls.js";
import { CSS2DRenderer } from "three/addons/renderers/CSS2DRenderer.js";
import { campusAt, MAIN, type Campuses } from "./campus/sites";
import type { Land } from "./first/unpack";
import { tagLayer } from "./map/places/tagLayer";
import { terrain } from "./map/ground/terrain";
import { post } from "./post";
import { bareLand } from "./lighting/land";
import { lightGround } from "./lighting/look";
import { mats } from "./mesh";
import { AMBIENT_MS, bareMap, readPhone, type Graphics, type Level } from "./quality";
import { sunShadows } from "./lighting/shadows";
import { bakeSky, clearSky } from "./lighting/sky";
import { softMoves } from "./frame/softMoves";
import { graphicsSetting } from "./ui/settings/graphics";
import type { ModelKind } from "./ui/settings/models";
import { ui } from "./ui/store";
import { drawnFlat, flatten } from "./camera/flat";
import type { photoCity, World } from "./ultra/city";
import { gpuName } from "./ultra/gpu";

export const phone = readPhone(location.search) ?? matchMedia("(pointer: coarse)").matches;

export type Stage = ReturnType<typeof stage>;

/** Toward the sun where the time of day does not move it. */
const NOON = new THREE.Vector3(-300, 280, 200);

export function stage(app: HTMLElement) {
  // graphics (quality.ts): the resolution caps the framebuffer, as dpr 3 with MSAA costs ~100 MB on a phone
  const graphics = graphicsSetting(phone, {
    look(g) {
      look(g.lighting);
      scene.background = skyFor(g);
    },
    resize(g) {
      renderer.setPixelRatio(dprOf(g));
      sun.shadow.mapSize.setScalar(shadowSize(g));
      sun.shadow.map?.dispose();
      sun.shadow.map = null; // three makes a new one at the new size
      renderer.shadowMap.needsUpdate = true;
      frame.invalidate();
      redraw();
    },
    redraw: () => redraw(),
    city: { ready: () => !!city?.ready(), load: (progress) => cityCode().then((c) => c.load(progress)), offered: () => cityCode().then((c) => c.offered()) },
  });
  const dprOf = (g: Graphics) => Math.min(devicePixelRatio, g.resolution);
  const g = graphics.now; // as the page starts; later ones come through look() and resize()
  // reversed depth keeps early-Z (log depth writes gl_FragDepth); three uses it when EXT_clip_control exists and keeps log depth otherwise.
  // MSAA is kept below dpr 2, where the extra pixels already smooth edges; powerPreference hints dGPU on high, iGPU on low/verylow
  const powerPreference: WebGLPowerPreference = g.lighting ? "high-performance" : g.motion ? "default" : "low-power";
  const renderer = new THREE.WebGLRenderer({ antialias: g.smooth && dprOf(g) < 2, powerPreference, reversedDepthBuffer: true, logarithmicDepthBuffer: true });
  ui.set({ gpu: gpuName(renderer.getContext()) });
  // each check stops the page until the GPU has answered, so only where someone reads the console
  renderer.debug.checkShaderErrors = import.meta.env.DEV || new URLSearchParams(location.search).has("dev");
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
  // world matrices are worked out once a frame in run(), not by each of its renders (the frame, the shadows, the labels)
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
  // scenery off (very low) keeps the flat gradient; the rest get the sky that daylight.ts tints (setGraphics swaps them)
  let clear: THREE.Texture | undefined;
  const clouds = () => (clear ??= clearSky());
  const skyFor = (g: Graphics) => (g.scenery ? clouds() : skyTex);
  scene.background = skyFor(g);
  scene.environmentIntensity = 0.4; // the hemisphere light already gives the ambient; this mostly adds reflections
  // distances are set from the campus size by fit(); set here so every material compiles with fog
  const fog = new THREE.Fog(HAZE, 1e4, 2e4);
  scene.fog = fog;
  const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 1, 20000);
  // CSS2DRenderer hides tags outside depth -1..1, but the reversed depth projection puts tags behind the camera in -1..0,
  // so the labels render through a copy of the camera with the standard projection
  const labelCamera = new THREE.PerspectiveCamera();
  const frame = post(renderer, scene, camera, phone, () => ui.get().mapMode !== "none");
  const controls = new MapControls(camera, labels.domElement);
  controls.maxPolarAngle = Math.PI * 0.47;
  controls.minDistance = 4;
  controls.maxDistance = 4000;
  // warm sun, cool sky fill: lit faces read warm and shaded faces cool, like daylight
  const SKY_FILL = 0xe3eefa, GROUND_FILL = 0x8f8a80;
  const hemi = new THREE.HemisphereLight(SKY_FILL, GROUND_FILL, 2.2);
  scene.add(hemi);
  // The sky gradient also lights everything, as scene.environment (bakeLight). The bare map is all matte, and a matte face gets the
  // same from the hemisphere light with the gradient's mean round it added: no bake, and no environment lookup in any pixel.
  for (const [c, top] of [[hemi.color, 0.75], [hemi.groundColor, 0.25]] as const)
    c.add(new THREE.Color("#eef1f4").lerp(new THREE.Color("#b9d3ec"), top).multiplyScalar((scene.environmentIntensity * Math.PI) / hemi.intensity));
  /** The gradient as scene.environment (diffuse and rough specular) and the sky that glass and metal reflect instead (sky.ts), before anything but the bare map shows. */
  function bakeLight(g: Graphics) {
    if (scene.environment || bareMap(g)) return;
    const envTex = skyTex.clone();
    envTex.mapping = THREE.EquirectangularReflectionMapping;
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromEquirectangular(envTex).texture;
    pmrem.dispose();
    envTex.dispose();
    hemi.color.set(SKY_FILL);
    hemi.groundColor.set(GROUND_FILL);
    bakeSky(renderer, NOON);
  }
  graphics.needs(bakeLight); // first of the needs: life/light/daylight.ts goes back to the light it finds
  const sun = new THREE.DirectionalLight(0xfff1dc, 1.6);
  // ~38 degrees up: longer shadows show building height
  sun.position.copy(NOON);
  sun.castShadow = true;
  // drawn only on a change, so its size costs memory, not frames; Ultra's city brings its own maps
  const shadowSize = (g: Graphics) => (phone || !g.scenery ? 1024 : g.ultra ? 1536 : g.lighting ? 4096 : 2048);
  sun.shadow.mapSize.setScalar(shadowSize(g));
  sun.shadow.bias = -0.0005;
  sun.shadow.radius = 2; // soft edges: PCF takes 5 taps whatever the radius, so this is free (shadows.ts sets it but on very low)
  scene.add(sun, sun.target); // the target moves with the shadow fit
  const shadows = sunShadows(renderer, sun, camera, (x, z) => ground3d.y(x, z));
  const finer = (g: Graphics) => g.lighting && g.scenery && !g.ultra;
  graphics.needs((g) => (finer(g) ? shadows.finer() : undefined));
  /** Ground heights (data/terrain.json from scripts/fetch_terrain.py, baked to bin/terrain.bin), set by setTerrain; flat until then or without the file. */
  let ground3d = terrain();
  const { ground, land, hillsMat, shadowCatcher, catchOnTerrain, flatten: flattenLand } = bareLand(renderer, scene, () => frame.invalidate());
  /** A group per model kind the Settings switches hide (ui/settings/models.ts): on the ground, hidden with it, but for indoor furniture. */
  const parts = new Map<ModelKind, THREE.Group>();
  const part = (k: ModelKind) => parts.get(k) ?? (parts.set(k, new THREE.Group()), (k === "indoor" ? scene : ground).add(parts.get(k)!), parts.get(k)!);
  /** How a building's exterior shows now (campus/exterior.ts), for Ultra's copy of it. */
  let exterior: World["exterior"] = () => undefined;
  let campuses: Campuses = {};
  /** Ultra's city. Its code, and the life/ effects it reads, come when that level is picked or offered. */
  let city: ReturnType<typeof photoCity> | undefined;
  const cityCode = () => import("./ultra/city").then((m) =>
    (city ??= m.photoCity({ renderer, scene, camera, sun, ground, parts, graphics: () => graphics.now, exterior: (code) => exterior(code) })));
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
   *  while any runs, every frame renders and high's picture settles as it goes (steady.ts), else in idle ones. Otherwise the scene holds still at the time it stopped:
   *  each runs with dt 0 before frames that render anyway. t: scene seconds, dt: seconds since the last frame. */
  const motion: ((t: number, dt: number) => void)[] = [];
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const moving = () => graphics.now.motion && !still.matches && motion.length > 0;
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

  /** What stands for all that the first frame draws: warm() and run() put it there. */
  const first = new THREE.Group();
  const drawTags = tagLayer(labels, scene, phone ? 8 : 0);
  graphics.needs((g) => frame.needs(g)?.then(redraw));

  return {
    renderer, labels, scene, camera, controls,
    /** The lights, fog and sun shadows, for life/light/daylight.ts; HAZE is the daytime fog and horizon colour. */
    sun, hemi, fog, HAZE, aimSun: (d: THREE.Vector3) => shadows.aim(d),
    /** The clear sky (sky.ts) under the clouds, which life/light/daylight.ts tints by the time of day. */
    get clouds() { return clouds(); },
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
    setTerrain(hills: Land | null) {
      ground3d = terrain(hills?.heights);
      if (hills) catchOnTerrain(hills.mesh);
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
    /** The Graphics preset and settings (ui/settings/graphics.ts): a change is saved and applied now. */
    setQuality: graphics.setQuality,
    setGraphics: graphics.pick,
    /** The Graphics settings in use. */
    graphics: () => graphics.now,
    /** The model detail in use (Graphics detail), and a call on each graphics change. */
    level: (): Level => graphics.now.detail,
    onLevel: graphics.onLevel,
    /** Run f for the settings in use, and again before each change shows: it fetches what they use and the page lacks. */
    needs: graphics.needs,
    /** Have what draws `o` built before the first frame (run). Only as the page starts. */
    warm: (o: THREE.Object3D) => void first.add(o),
    measure: graphics.measure,
    /** Start the render loop: `tick` every frame, `prerender` only before frames that render; `probe` wraps each frame
     *  (?dev dev/perf.ts). */
    run(tick: (dt: number) => void, prerender: () => void, probe?: { begin(): void; end(drew: boolean): void }) {
      let lastFrame = performance.now(), lastMotion = lastFrame, rendered = false, wasReal = false, fewer = false;
      const soft = softMoves(); // fewer: the last frame had fewer pixels by it
      // The first frame's shaders, the ground's three and those of warm(), take a GPU up to half a second each to build, one after the other,
      // and a frame that needs one stops the page until it is built. So ask for all of them here and draw no frame until they are in: the loading
      // screen covers the map, and the page goes on loading meanwhile. After the needs of the level it starts at: life/'s shader edits are all in by then,
      // and they are part of the shader. Each mesh has the attributes of the one it stands for, as those pick the shader too.
      const fills = new THREE.BufferGeometry().setAttribute("position", new THREE.BufferAttribute(new Float32Array(9), 3)).setAttribute("color", new THREE.BufferAttribute(new Float32Array(9), 3));
      let warming = true;
      const shade = (now: number) => shadows.frame(now, graphics.now.scenery, !graphics.now.ultra, finer(graphics.now));
      const warmed = () => (warming = false);
      // all at once: asked for one after the other, each waited for the page to be free to ask, which cost a software GPU 0.6 s
      first.add(new THREE.Mesh(land.geometry, land.material), new THREE.Mesh(land.geometry, hillsMat), new THREE.Mesh(fills, mats.ground), new THREE.Mesh(shadowCatcher.geometry, shadowCatcher.material));
      const built = () => {
        shade(performance.now()); // high's finer shadows are part of the shaders too
        const seen = renderer.compileAsync(first, camera, scene), cast = new THREE.Group();
        // what throws shadows is drawn a second time, into the shadow map: the far sides of its faces, with another shader
        for (const o of first.children as THREE.Mesh[]) if (o.customDepthMaterial) cast.add(o), ((o.material = o.customDepthMaterial).side = THREE.BackSide);
        renderer.setRenderTarget(new THREE.WebGLRenderTarget<THREE.Texture>(1, 1)); // that shader is one for a texture, without fog
        scene.fog = null;
        const thrown = renderer.compileAsync(cast, camera, scene);
        scene.fog = fog;
        renderer.setRenderTarget(null);
        return Promise.all([seen, thrown]);
      };
      void graphics.started().then(built).then(warmed, warmed);
      setTimeout(warmed, 5000); // a driver that never reports them built must not keep the map away
      renderer.setAnimationLoop((now) => {
        probe?.begin();
        const ms = now - lastFrame;
        tick(ms / 1000);
        lastFrame = now;
        if (warming) return void probe?.end(false);
        // Interiors bake contact shading into the floor: no extra scene pass for ambient occlusion while walking a storey.
        // `out`: the outdoors shows, from there or through the windows; a basement skips its motion and shadow refits.
        const { explore } = ui.get(), indoor = !!explore?.indoor, out = !indoor || ground.visible, eye = explore ? camera.position : controls.target;
        // Ultra's city under the app's scene (ultra/city.ts), with its own contact shading; it is today's main campus only, from outside, and Scenery off is the map alone
        const real = graphics.now.ultra && graphics.now.scenery && !indoor && ui.get().year === null && !!city?.ready() && campusAt(eye.x, eye.z, campuses) === MAIN;
        if (real !== wasReal) (wasReal = real), frame.invalidate(), redraw();
        if (out && !drawnFlat.value && shade(now)) redraw();
        const asked = dirty; // asked: a change beyond the scene's own motion, the only kind that moves a tag on screen
        const live = out && moving(), moves = live && (asked || now - lastMotion >= AMBIENT_MS), dt = now - lastMotion;
        if (moves) {
          sceneT += Math.min(dt, 100) / 1000; // a hidden tab's gap does not jump the scene
          for (const f of motion) f(sceneT, dt / 1000);
          (lastMotion = now), redraw();
        }
        const slowable = !real && (graphics.now.motion || graphics.now.lighting); // not Very low and Low, nor Ultra's city, which draws itself
        if (fewer && !(slowable && soft.at(now))) redraw(); // at rest: every pixel again
        if (!dirty) return void ((rendered = false), real ? city!.refine() : live || fewer || frame.refine(graphics.now.lighting && !indoor), probe?.end(false));
        if (!moves && out) for (const f of motion) f(sceneT, 0);
        // the gap since the last frame times it only if that frame rendered too; shadow redraws and plan renders are skipped
        const timed = moved && rendered && !renderer.shadowMap.needsUpdate && !ui.get().loading;
        if (timed) graphics.timed(ms);
        if (moved && slowable) soft.moved(now, timed ? ms : null, frame.busy());
        fewer = slowable && soft.at(now);
        rendered = true;
        moved = false;
        dirty = false; // before rendering, so a change made during the render still gets a frame
        prerender(); // says whether this frame is drawn flat
        shadowCatcher.visible = !graphics.now.lighting && out && !drawnFlat.value;
        flattenLand(drawnFlat.value);
        shadows.rest(drawnFlat.value);
        frame.keep(!real && graphics.now.lighting, slowable);
        scene.updateMatrixWorld();
        if (real) city!.draw();
        else frame.render(graphics.now.lighting && !indoor, fewer, asked);
        if (slowable) frame.sent();
        // their promises settle after this callback, so after the labels below too
        for (const done of waiting.splice(0)) done();
        // wind, water and traffic move no tag: skip laying out hundreds of them every frame
        if (asked && !ui.get().explore) {
          labelCamera.copy(camera, false).updateProjectionMatrix();
          flatten(labelCamera);
          drawTags(labelCamera);
        }
        probe?.end(true);
      });
    },
  };
}
