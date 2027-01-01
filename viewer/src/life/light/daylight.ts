// Calgary's time of day while Sky and seasons is on: the sun where it is now (or at ?time= / ?date=), warm and low at golden hour,
// a dim cool moon at night; hemisphere, fog, environment and the sky dome blend through twilight. Off, the fixed light of lighting/plainLight.ts.
import * as THREE from "three";
import { buildingsIn } from "../../campus/load";
import type { Stage } from "../../stage";
import { groundTint } from "../../lighting/look";
import { bakeSky } from "../../lighting/sky";
import { ui } from "../../ui/store";
import { bare, isNight, season, sunAt } from "../clock";
import { liveWeather, lookDate, onClock } from "../hooks";
import type { NightSky } from "../nightsky/stars";
import { noGrade, setGrade } from "./grade";
import { noAO } from "./noAO";
import { CLEAR, greyed, overcast } from "./overcast";
import { DAY, MOON, palette } from "./palette";
import { skyDome } from "./skyDome";
import { mirrorSky } from "./windows/mirror";

const MIN_SUN = Math.sin(15 * Math.PI / 180); // lower suns cast shadows many times an object's height that streak across campus; 15° is about winter noon
const REBAKE = Math.cos(3 * Math.PI / 180);
const GLOW = new THREE.Color(1, 0.45, 0.15);
/** By day, over the palette: less sky fill and a little more sun, so shade has depth, and haze that blues with distance instead of
 *  whitening. Not at night, which must stay readable, nor on Ultra: its city is lit from the palette as is (ultra/light.ts).
 *  Outdoor surfaces take grade.ts's light instead; this is for the rest (floor plans, rooms, signs). */
const SHADE = { sky: 0.78, sun: 1.15 }, HAZE = new THREE.Color(0.78, 0.86, 0.96);

/** By night the city's lamps (cityLights.ts) light the air over it: land and sky meet in that glow. */
const CITY = new THREE.Color(0.032, 0.02, 0.006), BLUE = new THREE.Color(0.001, 0.006, 0.02);

export function timeOfDay(st: Stage) {
  const { scene, renderer, sun, hemi, fog } = st;
  const noon = sun.position.clone().sub(sun.target.position).normalize(); // stage.ts's fixed sun
  const baked = noon.clone(); // stage.ts baked the reflections from the noon sun
  const dome = skyDome(st.clouds);
  dome.mesh.visible = false;
  dome.mesh.name = "sky";
  dome.mesh.onBeforeRender = (_r, _s, cam) => void (dome.u.lift.value = Math.max(cam.position.y - st.y(0, 0), 0));
  scene.add(dome.mesh);
  st.animate(mirrorSky(renderer, dome.mesh, () => st.graphics().lighting && !st.graphics().ultra, () => st.moving() || st.redraw())); // asked for each second, every frame it came with was taken for a new picture (frame/steady.ts)
  // the Rockies (scripts/fetch_horizon.py); without the file the dome shows downtown alone. Data, not colour: no sRGB, no mips
  void buildingsIn.then(() => new THREE.TextureLoader().load("/horizon.png", (t) => {
    t.generateMipmaps = false;
    t.minFilter = THREE.LinearFilter;
    dome.u.rockies.value = t;
    st.redraw();
  }));
  const on = () => st.graphics().sky;
  noAO(scene, dome.mesh, on);
  let changed = false;
  /** The stars, moon and planets (../nightsky/stars.ts), fetched when it first gets dark. */
  let night: NightSky | null = null, asked = false;
  function nightfall() {
    if (asked) return;
    asked = true;
    import("../nightsky/stars").then((m) => m.nightSky(st, dome.mesh)).then((n) => ((night = n), apply()), () => void (asked = false)); // offline: asked again within a minute
  }

  /** Re-bake the reflections when the sun has moved more than cos⁻¹(min) from the last bake. */
  const bake = (d: THREE.Vector3, min: number) => baked.dot(d) < min && (bakeSky(renderer, d), baked.copy(d));
  // ratio of two linear colours: tints the cloudy sky (painted for DAY) to the palette's
  const ratio = (out: THREE.Color, a: THREE.Color, b: THREE.Color) => out.setRGB(a.r / b.r, a.g / b.g, a.b / b.b);

  function apply() {
    if (!on()) return restore();
    changed = true;
    const date = lookDate();
    const s = sunAt(date);
    const p = palette(s.elevation), day = st.graphics().ultra ? 0 : p.day;
    p.fog.multiply(new THREE.Color(1, 1, 1).lerp(HAZE, day));
    const over = st.graphics().lighting && !st.graphics().ultra ? overcast(liveWeather(), p.day) : CLEAR;
    const dim = 0.4 + 0.6 * over.light; // the clouds are darker for the rain in them already (lighting/clouds.ts)
    p.fog.fromArray(greyed(p.fog.toArray(), over, dim));
    if (st.graphics().lighting && !st.graphics().ultra) {
      const hour = THREE.MathUtils.clamp(-s.elevation / 3, 0, 1) * THREE.MathUtils.clamp((s.elevation + 10) / 4, 0, 1) * (1 - over.grey); // the blue hour: with the sun under, ozone takes the red
      p.fog.multiply(new THREE.Color(1, 1, 1).lerp(new THREE.Color(0.8, 0.95, 1.35), hour));
      p.top.multiply(new THREE.Color(1, 1, 1).lerp(new THREE.Color(0.42, 0.8, 1.7), hour));
      p.fog.add(CITY.clone().multiplyScalar((1 - p.day) ** 3));
      p.top.add(BLUE.clone().multiplyScalar(1 - p.day));
    }
    p.top.multiplyScalar(1 + (dim - 1) * over.grey); // its blue is hidden: greyed, it would tint the clouds brown
    ui.set({ mood: { night: isNight(date), season: season(date) } });
    const real = new THREE.Vector3(s.x, s.y, s.z);
    const up = Math.max(s.y, MIN_SUN);
    // Ultra draws its own sky
    const dark = st.graphics().ultra ? 0 : THREE.MathUtils.clamp(-s.elevation / 6, 0, 1);
    if (dark && !night) nightfall();
    const moon = night?.(date, dark);
    const from = p.up ? new THREE.Vector3(s.x, 0, s.z).normalize().multiplyScalar(Math.sqrt(1 - up * up)).setY(up) : moon ?? MOON;
    st.aimSun(from);
    sun.color.copy(p.sun);
    // the palette is rich lighting's (high); without it the ground is unlit, so the rest takes a stronger sky and a weaker sun to match it
    const high = st.graphics().lighting, { lerp } = THREE.MathUtils;
    sun.intensity = p.sunI * (high ? 1 : lerp(1.6 / 3.3, 0.7, day)) * lerp(1, SHADE.sun, day);
    hemi.color.copy(p.sky);
    hemi.groundColor.copy(p.ground);
    hemi.intensity = p.hemiI * (high ? 1 : lerp(2, 1.7, day)) * lerp(1, SHADE.sky, day);
    if (st.graphics().ultra) noGrade(), groundTint.value.setRGB(1, 1, 1);
    else setGrade(real, s.elevation, from, sun, over, st.graphics().lighting && p.up ? p.gold : 0, st.graphics().lighting ? 0.55 : 1, st.graphics().lighting ? 0.34 : 0); // the lamps and windows stand out against less; below High the plain white paths would glare
    fog.color.copy(p.fog);
    scene.environmentIntensity = p.env * over.light;
    scene.background = null; // the dome draws the sky
    dome.mesh.visible = true;
    ratio(dome.u.tintH.value, p.fog, DAY.fog);
    ratio(dome.u.tintTop.value, p.top, DAY.top);
    dome.u.glow.value.copy(GLOW).multiplyScalar(p.gold * (1 - over.grey));
    dome.u.sunDir.value.copy(real);
    dome.u.stars.value = 1 - p.day;
    dome.u.snowLine.value = 0.75 - 0.4 * bare(date); // the Rockies stay white from about when the leaves fall to when they come back
    bake(real, REBAKE); // below the horizon Preetham's sky goes dark, so night reflections do too
    st.redraw();
  }

  /** Back to the plain map's light. */
  function restore() {
    dome.mesh.visible = false;
    night?.(lookDate(), 0);
    noGrade();
    if (ui.get().mood.season) ui.set({ mood: { night: false, season: null } });
    st.plainLight();
    if (!changed) return;
    changed = false;
    st.aimSun(noon);
    bake(noon, 1 - 1e-9);
    st.redraw();
  }

  apply();
  setInterval(apply, 60e3);
  st.onLevel(apply);
  onClock(apply);
}
