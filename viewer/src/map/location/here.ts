// "You are here": the blue position dot at the GPS fix (at the dead-reckoned or "I'm here" spot, when there is one), a disc
// for its accuracy, and the locate-me action.
import * as THREE from "three";
import { fakeFix, forget, inBox, located, OFF_CAMPUS, onLocated, position, watchGps, watching, type Box, type Position } from "./gps";
import { screenRotation, sizeSprite, steady, watchHeading } from "./heading";
import { stopSensors } from "./sensors";
import { ui } from "../../ui/store";

const BLUE = "#1d4ed8"; // walker blue (DESIGN.md): position only, never a control
/** ms between two redraws for the heading beam alone, at least. */
const BEAM_MS = 100;

/** A fixed-size blue dot with a white ring, like a map app's position dot, so it never grows over the room tags. */
function blueDot() {
  const dot = Object.assign(document.createElement("canvas"), { width: 64, height: 64 });
  const g = dot.getContext("2d")!;
  Object.assign(g, { shadowColor: "#0006", shadowBlur: 6, shadowOffsetY: 2, fillStyle: "#fff" });
  g.arc(32, 30, 22, 0, 2 * Math.PI);
  g.fill();
  g.shadowColor = "transparent";
  g.fillStyle = BLUE;
  g.beginPath();
  g.arc(32, 30, 15, 0, 2 * Math.PI);
  g.fill();
  const map = new THREE.CanvasTexture(dot);
  map.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false, sizeAttenuation: false }));
  s.onBeforeRender = (_r, _s, camera) => sizeSprite(s, camera, 0.018); // about 20 px across
  s.renderOrder = 11; // over the route line
  return s;
}

/** The heading beam: a fading blue fan pointing up from the sprite's centre, drawn under the dot; rotated to the compass heading. */
function beam() {
  const c = Object.assign(document.createElement("canvas"), { width: 128, height: 128 });
  const g = c.getContext("2d")!;
  const fade = g.createRadialGradient(64, 64, 8, 64, 64, 62);
  fade.addColorStop(0, BLUE + "cc");
  fade.addColorStop(1, BLUE + "00");
  g.fillStyle = fade;
  g.moveTo(64, 64);
  g.arc(64, 64, 62, -Math.PI / 2 - 0.6, -Math.PI / 2 + 0.6); // about 70 degrees wide, centred on up
  g.fill();
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false, sizeAttenuation: false }));
  s.onBeforeRender = (_r, _s, camera) => sizeSprite(s, camera, 0.05);
  s.renderOrder = 10; // under the dot
  s.visible = false; // until a compass heading comes in
  return s;
}

interface Scene {
  scene: THREE.Scene;
  camera: THREE.Camera;
  groundY: (x: number, z: number) => number;
  redraw: () => void;
  /** Move the camera to look at a point, framing size metres. */
  look: (at: THREE.Vector3, size: number) => void;
  /** The map turns with the phone (camera/topDown.ts), and redraws as it does. */
  turning: () => boolean;
}

/** The dev readout of the raw fix: where it points, and is browser altitude good enough to tell floors apart? */
const raw = (p: Position) =>
  `${p.lat.toFixed(6)}, ${p.lon.toFixed(6)} · world ${p.x.toFixed(0)}, ${p.z.toFixed(0)} m · accuracy ${p.accuracy.toFixed(1)} m · altitude ${p.altitude ?? "null"} · altitudeAccuracy ${p.altitudeAccuracy ?? "null"} · floorLevel ${p.floorLevel ?? "null"} · ${new Date(p.timestamp).toLocaleTimeString()}`;

/** The you-are-here marker; locate() starts the watch (from a tap) or recentres on the last fix. */
export function locator(d: Scene) {
  const dot = blueDot();
  dot.position.y = 1.2;
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1, 48).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ color: BLUE, transparent: true, opacity: 0.15, depthTest: false, depthWrite: false }));
  disc.position.y = 0.1;
  disc.renderOrder = 9; // under the route line
  const arrow = beam();
  arrow.position.y = 1.2;
  const here = new THREE.Group().add(disc, arrow, dot);
  /** Compass heading, degrees clockwise from true north; null until one comes in. */
  let heading: number | null = null;
  /** Main campus, set once layout.json is in; until then no fix is drawn. */
  let campus: Box | null = null;
  /** A tap asked to centre on the next fix. */
  let centre = false;
  /** Height of the tracked floor (floorWatch.ts); null: on the ground. */
  let level: (() => number) | null = null;
  /** On a route, the dot sits on the path (route/walkthrough/follow.ts); null: at the raw fix. */
  let pinned: THREE.Vector3 | null = null;
  const gps = (patch: Partial<ReturnType<typeof ui.get>["gps"]>) => ui.set({ gps: { ...ui.get().gps, ...patch } });

  function show(p: Position) {
    const fix = position();
    gps({ fixed: true, ...(fix && { raw: raw(fix) }) });
    if (!campus) return;
    const on = inBox(campus, p.x, p.z);
    gps({ msg: on ? "" : OFF_CAMPUS });
    // ?dev draws the dot off campus too, to debug where a bad fix points
    if (!on && !ui.get().dev) return void (here.removeFromParent(), (centre = false), d.redraw());
    if (pinned) here.position.copy(pinned);
    else here.position.set(p.x, level ? level() : d.groundY(p.x, p.z), p.z);
    disc.visible = !pinned;
    disc.scale.setScalar(Math.max(p.accuracy * 2, 1)); // accuracy is a 68% radius: twice it holds the user about 95% of the time
    d.scene.add(here);
    if (centre) d.look(here.position.clone(), Math.max(p.accuracy * 4, 120));
    centre = false;
    d.redraw();
  }
  onLocated(show);

  const calm = steady((deg) => {
    heading = deg;
    arrow.visible = true;
    if (here.parent) d.redraw();
  }, BEAM_MS);
  function turn(deg: number) {
    if (!d.turning()) return calm.read(deg);
    calm.reset();
    heading = deg; // for the frames the map draws as it turns
    arrow.visible = true;
  }

  return {
    /** Before each rendered frame: point the beam on screen, as the camera turns too. */
    frame() {
      if (heading !== null && here.parent) arrow.material.rotation = screenRotation(d.camera, here.position, heading);
    },
    setCampus(b: Box) {
      campus = b;
      const p = located();
      if (p) show(p);
    },
    /** Put the dot on a floor (its world y, read at each fix) or back on the ground (null). */
    setLevel(y: (() => number) | null) {
      level = y;
      const p = located();
      if (p && campus) show(p);
    },
    /** Put the dot on the route (a world point) or back at the raw fix (null). */
    pin(at: THREE.Vector3 | null) {
      pinned = at;
      const p = located();
      if (p && campus) show(p);
    },
    /** The dot is in the middle of the map (`at`: what the camera looks at), and this phone has a compass to turn the map by. */
    centred: (at: THREE.Vector3) => heading !== null && !!here.parent && here.position.distanceTo(at) < d.camera.position.distanceTo(at) / 10,
    locate(look = true) {
      centre = look;
      watchHeading(turn); // in the tap itself: iOS asks for motion permission only from a gesture
      const p = located();
      if (watching() && p) return show(p);
      gps({ on: true, msg: "" });
      watchGps((msg) => {
        gps({ on: watching(), msg });
        const p = located();
        if (p?.reckoned) show(p); // no GPS, but an "I'm here" says where the user is: that counts, and clears the message
      });
    },
    /** Location off: GPS, compass and motion stop, the dot goes. locate() starts it all again. */
    off() {
      stopSensors();
      forget();
      calm.reset();
      heading = null;
      arrow.visible = centre = false;
      here.removeFromParent();
      gps({ on: false, fixed: false, msg: "", raw: "", floor: "", track: "" });
      d.redraw();
    },
    /** ?dev: put the fix at world x, z (shift-click on the map) to try the app as if standing there. */
    fake(x: number, z: number, floorLevel: number | null) {
      gps({ on: true, msg: "" });
      fakeFix(x, z, floorLevel);
    },
  };
}
