// A room with no window in view hides all the outdoors behind its walls, which costs as much to draw as the room itself or more. So the GPU is asked,
// between the rooms and the outdoors, whether any pixel is still open (an occlusion query on a triangle at the far end of the view); while none is, the
// outdoors is left out. By what is drawn and not by the plan: a gap, a door ajar or a glass wall is an open pixel like any other.
import * as THREE from "three";

/** Frames in a row with no open pixel before the outdoors goes: one frame alone may be a wall passed close by. */
const SURE = 8;
/** Turned (rad) or gone (m) further than this since the last frame, the view keeps the outdoors: the answer comes a frame or two late, and a window would show empty that long. */
const TURN = 0.02, STEP = 0.4;

/** Whether `o` stands outdoors: in the ground (stage.ts marks it) or a building's outside model. */
const outdoors = (o: THREE.Object3D) => !!o.userData.outdoors || o.name === "exterior";

export function closedRoom(renderer: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) {
  const gl = renderer.getContext() as WebGL2RenderingContext, query = gl.createQuery()!;
  let inside = false, asked = false, closed = 0;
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
    onAfterRender: () => (gl.endQuery(gl.ANY_SAMPLES_PASSED), (asked = true)),
  });
  scene.add(probe);
  const out = (o: THREE.Object3D): boolean => {
    let is = known.get(o);
    if (is === undefined) known.set(o, (is = outdoors(o) || (!!o.parent && out(o.parent))));
    return is;
  };
  return {
    /** Opaque things in turn: the rooms, the question, the outdoors. */
    turn: (o: THREE.Object3D) => (!inside ? 0 : o === probe ? 0.1 : out(o) ? 0.2 : 0),
    indoors: (on: boolean) => void ((inside = on), (closed = 0)),
    /** Take in the GPU's answer, a frame or two late. True: a pixel opened while the outdoors was left out, so draw again. */
    opened() {
      if (!asked || !gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) return false;
      asked = false;
      const was = closed >= SURE;
      closed = gl.getQueryParameter(query, gl.QUERY_RESULT) ? 0 : closed + 1;
      return was && !closed;
    },
    /** Draw by f, without the outdoors where it cannot be seen. */
    draw(f: () => void) {
      if (!inside) return f();
      probe.visible = !asked;
      const calm = last.way.angleTo(camera.quaternion) < TURN && last.at.distanceTo(camera.position) < STEP;
      last.way.copy(camera.quaternion), last.at.copy(camera.position);
      // shadows are drawn in the same go, and the outdoors casts them
      if (closed >= SURE && calm && !renderer.shadowMap.needsUpdate) for (const o of scene.children) if (o.visible && outdoors(o)) (o.visible = false), hidden.push(o);
      try {
        f();
      } finally {
        for (const o of hidden.splice(0)) o.visible = true;
        probe.visible = false;
      }
    },
  };
}
