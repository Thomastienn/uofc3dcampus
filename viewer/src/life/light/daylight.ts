// Calgary's time of day on high: the sun where it is now (or at ?time= / ?date=), warm and low at golden hour, a dim cool
// moon at night; hemisphere, fog, environment and the sky dome blend through twilight. Medium and low keep the fixed noon look.
import * as THREE from "three";
import type { Stage } from "../../stage";
import { bakeSky } from "../../sky";
import { ui } from "../../ui/store";
import { season, sunAt } from "../clock";
import { lookDate, onClock } from "../hooks";
import { noAO } from "./noAO";
import { DAY, MOON, palette } from "./palette";
import { skyDome } from "./skyDome";

const MIN_SUN = Math.sin(6 * Math.PI / 180); // shadows from a sun lower than 6 degrees streak across the whole campus
const REBAKE = Math.cos(3 * Math.PI / 180);
const GLOW = new THREE.Color(1, 0.45, 0.15);

export function timeOfDay(st: Stage) {
  const { scene, renderer, sun, hemi, fog } = st;
  const noon = sun.position.clone().normalize(); // stage.ts's fixed sun, which medium and low keep
  const was = { sun: sun.color.clone(), sky: hemi.color.clone(), ground: hemi.groundColor.clone(), fog: fog.color.clone(), env: scene.environmentIntensity };
  const baked = noon.clone(); // stage.ts baked the reflections from the noon sun
  const dome = skyDome(st.clouds);
  dome.mesh.visible = false;
  scene.add(dome.mesh);
  const high = () => st.level() === "high";
  noAO(scene, dome.mesh, high);
  let changed = false;

  /** Re-bake the reflections when the sun has moved more than cos⁻¹(min) from the last bake. */
  const bake = (d: THREE.Vector3, min: number) => baked.dot(d) < min && (bakeSky(renderer, d), baked.copy(d));
  // ratio of two linear colours: tints the cloudy sky (painted for DAY) to the palette's
  const ratio = (out: THREE.Color, a: THREE.Color, b: THREE.Color) => out.setRGB(a.r / b.r, a.g / b.g, a.b / b.b);

  function apply() {
    if (!high()) return restore();
    changed = true;
    const date = lookDate(), s = sunAt(date);
    const p = palette(s.elevation);
    // the overlay goes dark once the sun is 3 degrees under, as the map does
    ui.set({ mood: { night: p.day < 0.25, season: season(date) } });
    const real = new THREE.Vector3(s.x, s.y, s.z);
    const up = Math.max(s.y, MIN_SUN);
    st.aimSun(p.up ? new THREE.Vector3(s.x, 0, s.z).normalize().multiplyScalar(Math.sqrt(1 - up * up)).setY(up) : MOON);
    sun.color.copy(p.sun);
    sun.intensity = p.sunI;
    hemi.color.copy(p.sky);
    hemi.groundColor.copy(p.ground);
    hemi.intensity = p.hemiI;
    fog.color.copy(p.fog);
    scene.environmentIntensity = p.env;
    scene.background = null; // the dome draws the sky
    dome.mesh.visible = true;
    ratio(dome.u.tintH.value, p.fog, DAY.fog);
    ratio(dome.u.tintTop.value, p.top, DAY.top);
    dome.u.glow.value.copy(GLOW).multiplyScalar(p.gold);
    dome.u.sunDir.value.copy(real);
    dome.u.stars.value = 1 - p.day;
    bake(real, REBAKE); // below the horizon Preetham's sky goes dark, so night reflections do too
    st.redraw();
  }

  /** Back to stage.ts's values exactly (look() already set the intensities, setLevel the background). */
  function restore() {
    dome.mesh.visible = false;
    if (ui.get().mood.season) ui.set({ mood: { night: false, season: null } });
    if (!changed) return;
    changed = false;
    st.aimSun(noon);
    sun.color.copy(was.sun);
    hemi.color.copy(was.sky);
    hemi.groundColor.copy(was.ground);
    fog.color.copy(was.fog);
    scene.environmentIntensity = was.env;
    bake(noon, 1 - 1e-9);
    st.redraw();
  }

  apply();
  setInterval(apply, 60e3);
  st.onLevel(apply);
  onClock(apply);
}
