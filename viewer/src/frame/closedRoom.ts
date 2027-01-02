// A room with no window in view hides all the outdoors behind its walls, which costs as much to draw as the room itself or more. So the GPU is asked,
// between the rooms and the outdoors, whether any pixel is still open (an occlusion query on a triangle at the far end of the view); while none is, the
// outdoors is left out. By what is drawn and not by the plan: a gap, a door ajar or a glass wall is an open pixel like any other.
import * as THREE from "three";

/** Answers in a row of no open pixel before the outdoors goes: one alone may be a wall passed close by. */
const SURE = 3;
/** The answer comes some frames late, and a window would show empty that long: a view that turns (rad) or goes (m) further than this in the frames an answer takes keeps the outdoors. */
const TURN = 0.03, STEP = 0.4;

/** Whether `o` stands outdoors: in the ground (stage.ts marks it) or a building's outside model. */
const outdoors = (o: THREE.Object3D) => !!o.userData.outdoors || o.name === "exterior";

export function closedRoom(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) {
  const gl = renderer.getContext() as WebGL2RenderingContext;
  // lag: the frames an answer takes, by the last ones; age: those since it was asked
  // asked: the answer is on its way, `old` if the view has jumped since; owed: the last frame left the outdoors out and asked nothing
  let query = gl.createQuery()!, inside = false, asked = false, old = false, owed = false, closed = 0, age = 0, lag = 2;
  renderer.domElement.addEventListener("webglcontextrestored", () => ((query = gl.createQuery()!), (asked = false), (closed = 0)));
  const last = { at: new THREE.Vector3(), way: new THREE.Quaternion() };
  const hidden: THREE.Object3D[] = [], known = new WeakMap<THREE.Object3D, boolean>();
  const probe = Object.assign(new THREE.Mesh(
    new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)),
    new THREE.ShaderMaterial({
      vertexShader: `void main() {
        #ifdef USE_REVERSED_DEPTH_BUFFER
          gl_Position = vec4(position.xy, 0.0, 1.0);
        #else
          gl_Position = vec4(position.xy, 1.0, 1.0);
        #endif
      }`,
      fragmentShader: "void main() { gl_FragColor = vec4(0.0); }", colorWrite: false, depthWrite: false,
    }),
  ), {
    name: "closedRoom", frustumCulled: false, visible: false,
    onBeforeRender: () => gl.beginQuery(gl.ANY_SAMPLES_PASSED, query),
    onAfterRender: () => (gl.endQuery(gl.ANY_SAMPLES_PASSED), (asked = true), (old = false), (age = 0)),
  });
  scene.add(probe);
  const out = (o: THREE.Object3D): boolean => {
    let is = known.get(o);
    if (is === undefined) known.set(o, (is = outdoors(o) || (!!o.parent && out(o.parent))));
    return is;
  };
  return {
    /** The question itself: to be drawn after all the opaque things of the rooms and before those `behind` it, or what fills a window would hide that it is open. */
    asks: (o: THREE.Object3D) => o === probe,
    behind: (o: THREE.Object3D) => inside && out(o),
    indoors: (on: boolean) => void ((inside = on), (closed = 0)),
    /** Take in the GPU's answer, some frames late. True: draw again, as a pixel opened while the outdoors was left out, or the last frame did not ask. */
    opened() {
      if (!asked || !gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) return false;
      asked = false;
      lag = Math.max(1, age, lag * 0.9);
      const was = closed >= SURE, again = owed;
      owed = false;
      closed = old || gl.getQueryParameter(query, gl.QUERY_RESULT) ? 0 : closed + 1;
      return again || (was && !closed);
    },
    /** Draw by f, without the outdoors where it cannot be seen. */
    draw(f: () => void) {
      if (!inside) return f();
      probe.visible = !asked;
      age++;
      const calm = last.way.angleTo(camera.quaternion) * lag < TURN && last.at.distanceTo(camera.position) * lag < STEP;
      last.way.copy(camera.quaternion), last.at.copy(camera.position);
      if (!calm) (closed = 0), (old = asked);
      // shadows are drawn in the same go, and the outdoors casts them
      const { needsUpdate, autoUpdate } = renderer.shadowMap;
      if (closed >= SURE && !needsUpdate && !autoUpdate) for (const o of scene.children) if (o.visible && outdoors(o)) (o.visible = false), hidden.push(o);
      try {
        f();
      } finally {
        owed = hidden.length > 0 && !probe.visible;
        for (const o of hidden.splice(0)) o.visible = true;
        probe.visible = false;
      }
    },
  };
}
